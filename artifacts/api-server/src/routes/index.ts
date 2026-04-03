import { Router, type IRouter } from "express";
import healthRouter from "./health";
import matchesRouter from "./matches";
import groupsRouter from "./groups";
import authRouter from "./auth";
import usersRouter from "./users";
import pushRouter from "./push";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(matchesRouter);
router.use(groupsRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(pushRouter);
router.use(notificationsRouter);

export default router;
