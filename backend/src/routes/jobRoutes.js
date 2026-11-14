const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { validateUrlFormat } = require('../utils/urlValidator');
const {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  updateJobStatus,
  deleteJob,
  verifyJobUrlEndpoint
} = require('../controllers/jobController');

router.use(protect);

const jobValidation = [
  body('company').trim().notEmpty().withMessage('Company name is required'),
  body('title').trim().notEmpty().withMessage('Job title is required'),
  body('jobUrl')
    .optional({ checkFalsy: true })
    .custom((val) => {
      const res = validateUrlFormat(val);
      if (!res.valid) {
        throw new Error(res.error);
      }
      return true;
    })
];

router.post('/verify-url', verifyJobUrlEndpoint);
router.get('/', getJobs);
router.get('/:id', getJobById);
router.post('/', validate(jobValidation), createJob);
router.put('/:id', updateJob);
router.patch('/:id/status', updateJobStatus);
router.delete('/:id', deleteJob);

module.exports = router;
