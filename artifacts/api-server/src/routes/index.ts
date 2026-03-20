import { Router, type IRouter } from "express";
import healthRouter from "./health";
import messagesRouter from "./messages";
import presenceRouter from "./presence";
import typingRouter from "./typing";
import reactionsRouter from "./reactions";
import giphyRouter from "./giphy";

const router: IRouter = Router();

router.use(healthRouter);
router.use(messagesRouter);
router.use(presenceRouter);
router.use(typingRouter);
router.use(reactionsRouter);
router.use(giphyRouter);

export default router;
