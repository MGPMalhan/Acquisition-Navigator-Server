import {
  computeBuyingPower,
  computeDealAffordability,
  computeExitValue,
  computeNetWorkingCapital,
} from "../services/calculator.service.js";

export async function exitValue(req, res, next) {
  try {
    const result = computeExitValue(req.body);
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
}

export async function netWorkingCapital(req, res, next) {
  try {
    const result = computeNetWorkingCapital(req.body);
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
}

export async function dealAffordability(req, res, next) {
  try {
    const result = computeDealAffordability(req.body);
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
}

export async function buyingPower(req, res, next) {
  try {
    const result = computeBuyingPower(req.body);
    if (!result.success) {
      res.status(400).json({ success: false, message: result.message });
      return;
    }
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
}
