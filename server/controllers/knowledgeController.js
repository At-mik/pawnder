import asyncHandler from '../middleware/asyncHandler.js';
import knowledgeService from '../services/knowledgeService.js';

const getKnowledgeResources = asyncHandler(async (req, res) => {
  const resources = await knowledgeService.getKnowledgeResources({ queryParams: req.query });
  res.status(200).json({ resources });
});

export default {
  getKnowledgeResources,
};
