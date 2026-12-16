import { Request, Response } from "express";
import { asyncHandler, sendOk } from "../../utils";
import { authService } from "./auth.service";
export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => sendOk(res, await authService.register(req.body), 201)),
  login: asyncHandler(async (req: Request, res: Response) => sendOk(res, await authService.login(req.body.email, req.body.password))),
  refresh: asyncHandler(async (req: Request, res: Response) => sendOk(res, await authService.refresh(req.body.refreshToken))),
  me: asyncHandler(async (req: Request, res: Response) => sendOk(res, await authService.me(req.auth!.userId)))
};
