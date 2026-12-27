const { google } = require('googleapis');
const jwt = require('jsonwebtoken');
const EmailIntegration = require('../models/EmailIntegration');
const JobApplication = require('../models/JobApplication');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

const DEFAULT_REDIRECT_URI = 'http://localhost:5000/api/integrations/google/callback';

const resolveRedirectUri = (req) => {
  const envRedirectUri = (
    process.env.GOOGLE_REDIRECT_URI ||
    process.env.GOOGLE_CALLBACK_URL ||
    ''
  ).trim();
  if (envRedirectUri) return envRedirectUri;

  const host = typeof req?.get === 'function' ? req.get('host') : null;
  if (host) {
    const forwardedProto = typeof req?.get === 'function' ? req.get('x-forwarded-proto') : null;
    const protocol = (forwardedProto ? forwardedProto.split(',')[0].trim() : '') || req?.protocol || 'http';
    return `${protocol}://${host}/api/integrations/google/callback`;
  }

  return DEFAULT_REDIRECT_URI;
};

const getGoogleConfig = (reqOrRedirectUri = null) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const envRedirectUri = (
    process.env.GOOGLE_REDIRECT_URI?.trim() ||
    process.env.GOOGLE_CALLBACK_URL?.trim() ||
    ''
  );
  const dynamicRedirect = typeof reqOrRedirectUri === 'string'
    ? reqOrRedirectUri.trim()
    : reqOrRedirectUri
      ? resolveRedirectUri(reqOrRedirectUri)
      : '';
  const redirectUri = envRedirectUri || dynamicRedirect || DEFAULT_REDIRECT_URI;

  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(
      clientId &&
      clientSecret &&
      redirectUri &&
      !/^(undefined|null)$/i.test(clientId) &&
      !/^(undefined|null)$/i.test(clientSecret)
    )
  };
};

// ─── OAuth2 Client Factory ────────────────────────────────────────────────────
// Built fresh each call so GOOGLE_REDIRECT_URI can vary between env setups.
const getOAuthClient = (reqOrRedirectUri = null) => {
  const { clientId, clientSecret, redirectUri, configured } = getGoogleConfig(reqOrRedirectUri);

  if (!configured) {
    throw new Error('Gmail sync is currently not configured on this server.');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
};

// ─── Keyword Sets for Job-Email Classification ────────────────────────────────
const INTERVIEW_KW = [
  'interview', 'schedule an interview', 'book a time', 'interview invitation',
  'we would like to invite', 'next round', 'phone screen', 'video call',
  'technical interview', 'hiring manager'
];
const ASSESSMENT_KW = [
  'assessment', 'coding challenge', 'take-home', 'hackerrank', 'codility',
  'online test', 'technical test', 'assignment', 'coding exercise'
];
const OFFER_KW = [
  'offer letter', 'job offer', 'we are pleased to offer', 'congratulations',
  'formal offer', 'employment offer', 'offer of employment'
];
const REJECTION_KW = [
  'we regret', 'not moving forward', 'will not be moving', 'other candidates',
  'position has been filled', 'unsuccessful', 'we have decided', 'not selected',
  'thank you for applying', 'position has been filled'
];
const APPLICATION_CONFIRM_KW = [
  'application received', 'application submitted', 'thank you for applying',
  'we received your application', 'confirmation of your application'
];
const JOB_EMAIL_KW = [
  ...INTERVIEW_KW, ...ASSESSMENT_KW, ...OFFER_KW, ...REJECTION_KW, ...APPLICATION_CONFIRM_KW
];

const EXCLUDED_SENDER_PATTERNS = [
  /youtube\.com/i,
  /redditmail\.com/i,
  /reddit\.com/i,
  /quora\.com/i,
  /medium\.com/i,
  /substack\.com/i,
  /pinterest\.com/i,
  /facebookmail\.com/i,
  /twitter\.com/i,
  /x\.com/i,
  /linkedin\.com\/comm/i,
  /messages-noreply@linkedin\.com/i,
  /notifications-noreply@linkedin\.com/i,
  /jobalerts-noreply@linkedin\.com/i,
  /newsletter/i,
  /digest/i
];

const isExcludedSender = (fromHeader = '', subject = '') => {
  const combined = `${fromHeader} ${subject}`;
  return EXCLUDED_SENDER_PATTERNS.some((re) => re.test(combined));
};

// ─── Classify a single email ──────────────────────────────────────────────────
const classifyEmail = (subject = '', snippet = '', fromHeader = '') => {
  if (isExcludedSender(fromHeader, subject)) return null;
  const haystack = `${subject} ${snippet}`.toLowerCase();

  if (OFFER_KW.some(kw => haystack.includes(kw))) return { type: 'Offered', label: 'Offer Letter' };
  if (INTERVIEW_KW.some(kw => haystack.includes(kw))) return { type: 'Interviewing', label: 'Interview Invitation' };
  if (ASSESSMENT_KW.some(kw => haystack.includes(kw))) return { type: 'Assessment', label: 'Assessment / Test' };
  if (REJECTION_KW.some(kw => haystack.includes(kw))) return { type: 'Rejected', label: 'Rejection' };
  if (APPLICATION_CONFIRM_KW.some(kw => haystack.includes(kw))) return { type: 'Applied', label: 'Application Confirmation' };
  return null; // Not job-related
};

// ─── Extract company name from sender domain or subject ───────────────────────
const extractCompany = (fromHeader = '', subject = '') => {
  // Try sender domain first (from: "Name <email@company.com>")
  const domainMatch = fromHeader.match(/@([\w-]+)\./);
  if (domainMatch) {
    const domain = domainMatch[1];
    // Skip generic providers
    if (!['gmail', 'yahoo', 'outlook', 'hotmail', 'icloud', 'noreply', 'notifications'].includes(domain)) {
      return domain.charAt(0).toUpperCase() + domain.slice(1);
    }
  }
  // Fallback: extract "at XYZ" from subject
  const atMatch = subject.match(/\bat\s+([A-Z][A-Za-z0-9&. -]{1,30})/);
  if (atMatch) return atMatch[1].trim();
  return null;
};

// ─── Build an OAuth2 client with stored tokens for a user ────────────────────
const getAuthorizedClient = async (userId) => {
  const integration = await EmailIntegration.findOne({ userId }).select('+accessToken +refreshToken');
  if (!integration || !integration.refreshToken) {
    throw new Error('Google account not connected. Please authorize Gmail access first.');
  }

  const oAuth2Client = getOAuthClient();
  oAuth2Client.setCredentials({
    access_token: integration.accessToken,
    refresh_token: integration.refreshToken,
    expiry_date: integration.tokenExpiry ? integration.tokenExpiry.getTime() : undefined
  });

  // Handle automatic token refresh
  oAuth2Client.on('tokens', async (tokens) => {
    if (tokens.access_token) {
      integration.accessToken = tokens.access_token;
      if (tokens.expiry_date) integration.tokenExpiry = new Date(tokens.expiry_date);
      await integration.save();
    }
  });

  return oAuth2Client;
};

// ─── PUBLIC API ───────────────────────────────────────────────────────────────

const emailService = {
  getGoogleConfig,
  resolveRedirectUri,

  /**
   * Returns a properly URL-encoded Google OAuth2 authorization URL using URLSearchParams.
   * Signs `state` with userId so the unauthenticated redirect callback can safely verify identity.
   */
  getAuthUrl: (userId, reqOrRedirectUri = null) => {
    const { clientId, redirectUri, configured } = getGoogleConfig(reqOrRedirectUri);
    if (!configured) {
      throw new Error('Gmail sync is currently not configured on this server.');
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email',
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true'
    });

    if (userId) {
      const stateToken = jwt.sign(
        { uid: String(userId), purpose: 'gmail_oauth', redirectUri },
        process.env.JWT_SECRET || 'applyiq_oauth_state_secret',
        { expiresIn: '15m' }
      );
      params.set('state', stateToken);
    }

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  },

  /**
   * Exchange an OAuth authorization code for access + refresh tokens.
   * Stores them in the EmailIntegration document for the user.
   * Returns { email, connected: true }.
   */
  handleOAuthCallback: async (userId, code, reqOrRedirectUri = null) => {
    const oAuth2Client = getOAuthClient(reqOrRedirectUri);
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Get the connected Google account email
    const oauth2 = google.oauth2({ version: 'v2', auth: oAuth2Client });
    const userInfo = await oauth2.userinfo.get();
    const googleEmail = userInfo.data.email;

    // Persist tokens
    let integration = await EmailIntegration.findOne({ userId }).select('+accessToken +refreshToken');
    if (!integration) {
      integration = new EmailIntegration({ userId });
    }

    integration.googleConnected = true;
    integration.accessToken = tokens.access_token;
    integration.refreshToken = tokens.refresh_token || integration.refreshToken; // Keep existing if not rotated
    integration.tokenExpiry = tokens.expiry_date ? new Date(tokens.expiry_date) : null;
    integration.googleEmail = googleEmail;
    integration.lastSyncedAt = new Date();
    await integration.save();

    logger.info(`Gmail OAuth connected for userId=${userId}, email=${googleEmail}`);
    return { email: googleEmail, connected: true };
  },

  /**
   * Disconnect Google – clears all tokens and marks disconnected.
   */
  disconnect: async (userId) => {
    const integration = await EmailIntegration.findOne({ userId }).select('+accessToken +refreshToken');
    if (integration) {
      // Attempt to revoke access token (non-blocking)
      if (integration.accessToken) {
        try {
          const oAuth2Client = getOAuthClient();
          await oAuth2Client.revokeToken(integration.accessToken);
        } catch (e) {
          logger.warn(`Could not revoke Google token: ${e.message}`);
        }
      }
      integration.googleConnected = false;
      integration.accessToken = null;
      integration.refreshToken = null;
      integration.tokenExpiry = null;
      integration.googleEmail = null;
      await integration.save();
    }
    return { connected: false };
  },

  /**
   * Scan Gmail inbox for job-related emails using real Gmail API.
   * Fetches last 100 messages matching a job-email query.
   * Classifies each using keyword matching.
   * Never generates fabricated emails.
   * Returns the structured list saved to the integration document.
   */
  scanInboxForApplications: async (userId) => {
    let integration = await EmailIntegration.findOne({ userId }).select('+accessToken +refreshToken');

    if (!integration || !integration.googleConnected || !integration.refreshToken) {
      return {
        connected: false,
        message: 'Google account not connected. Click "Connect Gmail" to authorize.',
        detectedEmails: integration?.detectedEmails || [],
        lastSyncedAt: integration?.lastSyncedAt || null
      };
    }

    try {
      const oAuth2Client = await getAuthorizedClient(userId);
      const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

      // Query recent messages (last 7 days) — NOT restricted to is:unread so subsequent scans stay reliable
      const query =
        'newer_than:7d (interview OR assessment OR "job offer" OR "offer letter" OR rejection OR "application received" OR "application confirmation" OR "not moving forward" OR "coding challenge" OR "take home")';

      const listRes = await gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: 100
      });

      const messages = listRes.data.messages || [];
      if (messages.length === 0) {
        integration.lastSyncedAt = new Date();
        await integration.save();
        return {
          connected: true,
          detectedEmails: integration.detectedEmails || [],
          lastSyncedAt: integration.lastSyncedAt,
          newCount: 0
        };
      }

      // Fetch message details in batches of 20
      const existingIds = new Set((integration.detectedEmails || []).map(e => e.emailId));
      const newEmails = [];

      for (let i = 0; i < Math.min(messages.length, 50); i++) {
        const msgId = messages[i].id;
        if (existingIds.has(msgId)) continue; // Skip already-detected

        try {
          const msgRes = await gmail.users.messages.get({
            userId: 'me',
            id: msgId,
            format: 'metadata',
            metadataHeaders: ['Subject', 'From', 'Date']
          });

          const headers = msgRes.data.payload?.headers || [];
          const getHeader = (name) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

          const subject = getHeader('Subject');
          const from = getHeader('From');
          const dateStr = getHeader('Date');
          const snippet = msgRes.data.snippet || '';

          const classification = classifyEmail(subject, snippet, from);
          if (!classification) continue; // Not job-relevant or excluded social/newsletter domain

          const detectedCompany = extractCompany(from, subject);

          // Try to match to an existing job application
          let matchedJobId = null;
          if (detectedCompany) {
            const matchedJob = await JobApplication.findOne({
              userId,
              company: { $regex: new RegExp(detectedCompany.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }
            }).sort({ updatedAt: -1 });
            if (matchedJob) matchedJobId = matchedJob._id;
          }

          const emailEntry = {
            emailId: msgId,
            from,
            subject,
            date: dateStr ? new Date(dateStr) : new Date(),
            snippet: snippet.slice(0, 200),
            detectedCompany: detectedCompany || 'Unknown',
            suggestedStatus: classification.type,
            emailLabel: classification.label,
            matchedJobId,
            userActionTaken: 'pending'
          };

          newEmails.push(emailEntry);
        } catch (msgErr) {
          logger.warn(`Could not fetch message ${msgId}: ${msgErr.message}`);
        }
      }

      if (newEmails.length > 0) {
        // Prepend new emails to list (keep max 200 total)
        integration.detectedEmails = [...newEmails, ...(integration.detectedEmails || [])].slice(0, 200);

        // Create deduplicated in-app notifications keyed by Gmail messageId
        for (const email of newEmails.slice(0, 5)) {
          const eventKey = `gmail_${email.emailId}`;
          const exists = await Notification.findOne({ userId, eventKey }).lean();
          if (exists) continue;
          await Notification.create({
            userId,
            eventKey,
            title: `${email.emailLabel} Detected`,
            message: `From ${email.detectedCompany}: "${email.subject.slice(0, 80)}" — approval required to update status.`,
            type: 'email_detected',
            actionUrl: '/notifications',
            metadata: {
              emailId: email.emailId,
              detectedCompany: email.detectedCompany,
              suggestedStatus: email.suggestedStatus,
              matchedJobId: email.matchedJobId || null,
              actionStatus: 'pending'
            }
          });
        }
      }

      integration.lastSyncedAt = new Date();
      await integration.save();

      return {
        connected: true,
        detectedEmails: integration.detectedEmails,
        lastSyncedAt: integration.lastSyncedAt,
        newCount: newEmails.length
      };
    } catch (err) {
      logger.error(`Gmail scan error for userId=${userId}: ${err.message}`);

      // If token revoked or invalid, mark as disconnected
      if (err.message?.includes('invalid_grant') || err.message?.includes('Token has been expired')) {
        await EmailIntegration.findOneAndUpdate({ userId }, {
          googleConnected: false,
          accessToken: null,
          refreshToken: null
        });
        throw new Error('Gmail authorization expired. Please reconnect your Google account.');
      }

      throw err;
    }
  },

  /**
   * User accepts or rejects the suggested application status update.
   * On accept: updates the matched job application status.
   * Never auto-applies — always requires explicit user approval.
   */
  handleUserDecision: async (userId, emailId, decision) => {
    const integration = await EmailIntegration.findOne({ userId });
    if (!integration) throw new Error('Integration not found');

    const emailEntry = integration.detectedEmails.find(e => e.emailId === emailId);
    if (!emailEntry) throw new Error('Email record not found');
    if (emailEntry.userActionTaken !== 'pending') {
      return { success: true, emailEntry, message: 'Already actioned' };
    }

    if (decision === 'accept' && emailEntry.matchedJobId && emailEntry.suggestedStatus) {
      await JobApplication.findOneAndUpdate(
        { _id: emailEntry.matchedJobId, userId },
        { status: emailEntry.suggestedStatus }
      );
      emailEntry.userActionTaken = 'accepted';
    } else {
      emailEntry.userActionTaken = 'dismissed';
    }

    await integration.save();

    // Keep corresponding notification card in sync so inline action buttons update cleanly
    await Notification.updateMany(
      { userId, eventKey: `gmail_${emailId}` },
      {
        $set: {
          read: true,
          'metadata.actionStatus': emailEntry.userActionTaken
        }
      }
    ).catch(() => {});

    return { success: true, emailEntry };
  }
};

module.exports = emailService;
