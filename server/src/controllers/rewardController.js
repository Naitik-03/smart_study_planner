import * as rewardModel from "../models/rewardModel.js";

export async function getRewards(req, res) {
  const rewards = await rewardModel.getRewardsSummary(req.user.id);
  res.json({ rewards, badgeCatalog: rewardModel.BADGE_DEFINITIONS });
}
