const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

/**
 * Replace Unicode ligatures (ﬁ, ﬂ, ﬀ, ﬃ, ﬄ, etc.) and smart punctuation with
 * WinAnsi-safe ASCII characters so PDFKit's built-in Helvetica never renders "û".
 */
function sanitizePdfText(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .replace(/\uFB05/g, 'ft')
    .replace(/\uFB06/g, 'st')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Deduplicate education entries so school/college lines never appear twice.
 */
function deduplicateEducation(education = []) {
  const seen = new Set();
  const out = [];
  for (const edu of education) {
    const degree = sanitizePdfText(edu?.degree || '');
    const inst = sanitizePdfText(edu?.institution || '');
    const year = sanitizePdfText(edu?.year || '');
    const gpa = sanitizePdfText(edu?.gpa || '');
    const key = `${inst.toLowerCase()}|${year}`.replace(/[^a-z0-9|]/g, '');
    if (!inst && !degree) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      degree: degree && degree.toLowerCase() !== inst.toLowerCase() ? degree : '',
      institution: inst,
      year,
      gpa
    });
  }
  return out;
}

/**
 * Generate a clean, printable PDF for a tailored resume and save it into uploads/documents.
 * Returns { filePath, relativeUrl, filename, size, mimeType }.
 */
async function generateTailoredResumePdf({
  candidateName,
  contact = {},
  targetRole = 'Target Role',
  optimizedSummary = '',
  optimizedExperience = [],
  skills = [],
  education = [],
  highlightedKeywords = []
}) {
  const docsDir = path.join(__dirname, '../../uploads/documents');
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  const safeRole = String(targetRole || 'Role').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'Role';
  const dateTag = new Date().toISOString().slice(0, 10);
  const title = `Tailored_Resume_${safeRole}_${dateTag}.pdf`;
  const diskName = `${Date.now()}-${Math.round(Math.random() * 1e6)}-${title}`;
  const fullPath = path.join(docsDir, diskName);

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(fullPath);

    stream.on('finish', resolve);
    stream.on('error', reject);
    doc.on('error', reject);

    doc.pipe(stream);

    // Header
    doc.fontSize(18).font('Helvetica-Bold').fillColor('#0f172a').text(sanitizePdfText(candidateName || contact.name || 'Candidate'));
    const contactParts = [contact.email, contact.phone, contact.location, contact.linkedin, contact.github]
      .map(sanitizePdfText)
      .filter(Boolean);
    if (contactParts.length > 0) {
      doc.moveDown(0.2);
      doc.fontSize(9).font('Helvetica').fillColor('#475569').text(contactParts.join('  |  '));
    }
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica-Bold').fillColor('#2563eb').text(`Target Role: ${sanitizePdfText(targetRole)}`);
    doc.moveDown(0.4);
    doc.strokeColor('#cbd5e1').lineWidth(0.75).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.8);

    // Professional Summary
    if (optimizedSummary) {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text('SUMMARY');
      doc.moveDown(0.25);
      doc.fontSize(9.5).font('Helvetica').fillColor('#1e293b').text(sanitizePdfText(optimizedSummary), { lineGap: 2 });
      doc.moveDown(0.8);
    }

    // Skills
    const combinedSkills = [...new Set([
      ...(Array.isArray(skills) ? skills : []),
      ...(Array.isArray(highlightedKeywords) ? highlightedKeywords : [])
    ].map(sanitizePdfText))].filter(Boolean);
    if (combinedSkills.length > 0) {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text('SKILLS & KEYWORDS');
      doc.moveDown(0.25);
      doc.fontSize(9.5).font('Helvetica').fillColor('#1e293b').text(combinedSkills.join(', '), { lineGap: 2 });
      doc.moveDown(0.8);
    }

    // Experience & Projects
    if (Array.isArray(optimizedExperience) && optimizedExperience.length > 0) {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text('EXPERIENCE & PROJECTS');
      doc.moveDown(0.3);

      for (const exp of optimizedExperience) {
        const heading = [exp.company, exp.role].map(sanitizePdfText).filter(Boolean).join(' - ') || 'Entry';
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a').text(heading);
        const bullets = Array.isArray(exp.tailoredBullets) && exp.tailoredBullets.length > 0
          ? exp.tailoredBullets
          : (Array.isArray(exp.originalBullets) ? exp.originalBullets : []);

        doc.fontSize(9.5).font('Helvetica').fillColor('#1e293b');
        for (const b of bullets) {
          const cleanBullet = sanitizePdfText(b);
          if (cleanBullet) doc.text(`-  ${cleanBullet}`, { indent: 12, lineGap: 1.5 });
        }
        doc.moveDown(0.5);
      }
    }

    // Education (deduplicated)
    const uniqueEdu = deduplicateEducation(Array.isArray(education) ? education : []);
    if (uniqueEdu.length > 0) {
      doc.moveDown(0.3);
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text('EDUCATION');
      doc.moveDown(0.25);
      doc.fontSize(9.5).font('Helvetica').fillColor('#1e293b');
      for (const edu of uniqueEdu) {
        const parts = [edu.degree, edu.institution, edu.year, edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean);
        if (parts.length > 0) {
          doc.text(parts.join('  |  '), { lineGap: 1.5 });
        }
      }
    }

    doc.end();
  });

  const stats = fs.statSync(fullPath);
  return {
    title,
    filePath: fullPath,
    relativeUrl: `/uploads/documents/${diskName}`,
    size: stats.size,
    mimeType: 'application/pdf'
  };
}

module.exports = {
  generateTailoredResumePdf,
  sanitizePdfText,
  deduplicateEducation
};
