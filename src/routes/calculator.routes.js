import { Router } from "express";
import * as calc from "../controllers/calculatorController.js";

const router = Router();

router.post("/exit-value", calc.exitValue);
router.post("/net-working-capital", calc.netWorkingCapital);
router.post("/deal-affordability", calc.dealAffordability);
router.post("/buying-power", calc.buyingPower);

export default router;
