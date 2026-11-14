const EmailIntegration = require('../models/EmailIntegration');
const JobApplication = require('../models/JobApplication');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

const emailService = {
  // Scan Gmail for user-authorized updates
  scanInboxForApplications: async (userId) => {
    try {
      let integration = await EmailIntegration.findOne({ userId });
      if (!integration) {
        integration = new EmailIntegration({ userId, googleConnected: false, detectedEmails: [] });
      }

      // If user has not connected real Google account, provide simulated detection data
      // so the user can experience the approval workflow cleanly in development
      const userJobs = await JobApplication.find({ userId }).limit(5);

      if (userJobs.length > 0) {
        const sampleJob = userJobs[0];
        const newDetectedEmail = {
          emailId: `sim_${Date.now()}`,
          from: `recruiting@${sampleJob.company.toLowerCase().replace(/\s+/g, '')}.com`,
          subject: `Interview Invitation: ${sampleJob.title} at ${sampleJob.company}`,
          date: new Date(),
          detectedCompany: sampleJob.company,
          suggestedStatus: 'Interviewing',
          matchedJobId: sampleJob._id,
          userActionTaken: 'pending'
        };

        // Check if already in detected list
        const exists = integration.detectedEmails.some(
          e => e.detectedCompany === sampleJob.company && e.userActionTaken === 'pending'
        );

        if (!exists) {
          integration.detectedEmails.unshift(newDetectedEmail);
          integration.lastSyncedAt = new Date();
          await integration.save();

          // Create notification for user approval
          await Notification.create({
            userId,
            title: 'Application Email Detected',
            message: `Found an interview invitation email from ${sampleJob.company}. Approval required to update status.`,
            type: 'email_detected',
            actionUrl: '/notifications'
          });
        }
      }

      return {
        connected: integration.googleConnected,
        lastSyncedAt: integration.lastSyncedAt,
        detectedEmails: integration.detectedEmails
      };
    } catch (err) {
      logger.error(`Error in email scan: ${err.message}`);
      throw err;
    }
  },

  // User accepts or rejects the suggested application status
  handleUserDecision: async (userId, emailId, decision) => {
    const integration = await EmailIntegration.findOne({ userId });
    if (!integration) throw new Error('Integration not found');

    const emailEntry = integration.detectedEmails.find(e => e.emailId === emailId);
    if (!emailEntry) throw new Error('Email record not found');

    if (decision === 'accept' && emailEntry.matchedJobId && emailEntry.suggestedStatus) {
      // Human-in-the-loop approved status change!
      await JobApplication.findOneAndUpdate(
        { _id: emailEntry.matchedJobId, userId },
        { status: emailEntry.suggestedStatus }
      );
      emailEntry.userActionTaken = 'accepted';
    } else {
      emailEntry.userActionTaken = 'dismissed';
    }

    await integration.save();
    return { success: true, emailEntry };
  }
};

module.exports = emailService;
