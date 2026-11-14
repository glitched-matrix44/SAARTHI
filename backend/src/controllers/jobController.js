const JobApplication = require('../models/JobApplication');
const UserActivity = require('../models/UserActivity');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const { validateUrlFormat, checkSSRF, verifyJobUrl } = require('../utils/urlValidator');

const verifyJobUrlEndpoint = async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string' || !url.trim()) {
      return errorResponse(res, 400, 'URL is required for verification');
    }

    const verification = await verifyJobUrl(url.trim());
    if (!verification.valid) {
      return errorResponse(res, 400, verification.message, {
        status: verification.status,
        valid: false
      });
    }

    return successResponse(res, 200, verification.message, verification);
  } catch (error) {
    next(error);
  }
};

const getJobs = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { status, search, source, sort = '-createdAt', page = 1, limit = 50 } = req.query;

    const filter = { userId };

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (source && source !== 'all') {
      filter.applicationSource = source;
    }

    if (search) {
      filter.$or = [
        { company: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await JobApplication.countDocuments(filter);
    const jobs = await JobApplication.find(filter)
      .populate('resumeId', 'filename')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    return successResponse(res, 200, 'Jobs retrieved successfully', jobs, {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    next(error);
  }
};

const getJobById = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const job = await JobApplication.findOne({ _id: req.params.id, userId }).populate('resumeId');

    if (!job) return errorResponse(res, 404, 'Job application not found');
    return successResponse(res, 200, 'Job details retrieved', job);
  } catch (error) {
    next(error);
  }
};

const createJob = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const jobData = { ...req.body, userId };

    if (req.body.jobUrl && req.body.jobUrl.trim()) {
      const urlCheck = await verifyJobUrl(req.body.jobUrl.trim());
      if (!urlCheck.valid) {
        return errorResponse(res, 400, urlCheck.message, {
          field: 'jobUrl',
          status: urlCheck.status
        });
      }
      jobData.jobUrl = urlCheck.normalizedUrl || req.body.jobUrl.trim();
      jobData.urlVerification = {
        status: urlCheck.status,
        message: urlCheck.message,
        verifiedAt: new Date(),
        httpStatus: urlCheck.httpStatus || null
      };
    }

    const job = await JobApplication.create(jobData);

    await UserActivity.create({
      userId,
      action: 'JOB_CREATED',
      description: `Added job application: ${job.title} at ${job.company}`,
      metadata: { jobId: job._id }
    });

    return successResponse(res, 201, 'Job application created', job);
  } catch (error) {
    next(error);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const job = await JobApplication.findOne({ _id: req.params.id, userId });
    if (!job) return errorResponse(res, 404, 'Job application not found');

    if (req.body.jobUrl !== undefined) {
      if (req.body.jobUrl && req.body.jobUrl.trim()) {
        const urlCheck = await verifyJobUrl(req.body.jobUrl.trim());
        if (!urlCheck.valid) {
          return errorResponse(res, 400, urlCheck.message, {
            field: 'jobUrl',
            status: urlCheck.status
          });
        }
        job.jobUrl = urlCheck.normalizedUrl || req.body.jobUrl.trim();
        job.urlVerification = {
          status: urlCheck.status,
          message: urlCheck.message,
          verifiedAt: new Date(),
          httpStatus: urlCheck.httpStatus || null
        };
      } else {
        job.jobUrl = '';
        job.urlVerification = {
          status: 'unverified',
          message: '',
          verifiedAt: null,
          httpStatus: null
        };
      }
    }

    // Apply updated fields
    const updatableFields = [
      'company', 'title', 'description', 'salaryMin', 'salaryMax',
      'currency', 'location', 'employmentType', 'applicationSource',
      'notes', 'contactName', 'contactEmail', 'appliedDate', 'order'
    ];
    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) job[field] = req.body[field];
    });

    if (req.body.status && req.body.status !== job.status) {
      const validStatuses = ['Saved', 'Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'];
      if (validStatuses.includes(req.body.status)) {
        job.status = req.body.status;
      }
    }

    await job.save();

    await UserActivity.create({
      userId,
      action: 'JOB_UPDATED',
      description: `Updated application for ${job.title} at ${job.company}`,
      metadata: { jobId: job._id }
    });

    return successResponse(res, 200, 'Job application updated', job);
  } catch (error) {
    next(error);
  }
};

const updateJobStatus = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { status, order, note } = req.body;

    const validStatuses = ['Saved', 'Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'];
    if (!validStatuses.includes(status)) {
      return errorResponse(res, 400, 'Invalid status provided');
    }

    const job = await JobApplication.findOne({ _id: req.params.id, userId });
    if (!job) return errorResponse(res, 404, 'Job application not found');

    const previousStatus = job.status;
    job.status = status;
    if (order !== undefined) job.order = order;

    // Track status history without duplicate consecutive entries
    if (!job.statusHistory) job.statusHistory = [];
    const lastEntry = job.statusHistory.length > 0 ? job.statusHistory[job.statusHistory.length - 1] : null;
    if (!lastEntry || lastEntry.status !== status) {
      job.statusHistory.push({
        status,
        changedAt: new Date(),
        note: note || `Status transitioned from ${previousStatus} to ${status}`
      });
    }

    await job.save();

    await UserActivity.create({
      userId,
      action: 'STATUS_CHANGED',
      description: `Moved ${job.title} at ${job.company} from ${previousStatus} to ${status}`,
      metadata: { jobId: job._id, previousStatus, newStatus: status }
    });

    return successResponse(res, 200, 'Job status updated successfully', job);
  } catch (error) {
    next(error);
  }
};

const deleteJob = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const job = await JobApplication.findOneAndDelete({ _id: req.params.id, userId });

    if (!job) return errorResponse(res, 404, 'Job application not found');

    await UserActivity.create({
      userId,
      action: 'JOB_DELETED',
      description: `Removed job application for ${job.title} at ${job.company}`
    });

    return successResponse(res, 200, 'Job application deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  updateJobStatus,
  deleteJob,
  verifyJobUrlEndpoint
};
