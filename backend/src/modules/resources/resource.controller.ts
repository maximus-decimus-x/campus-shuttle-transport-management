import { Request, Response } from "express";
import { asyncHandler, sendOk } from "../../utils";
import { resourceService } from "./resource.service";
const auth = (req: Request) => req.auth!;
export const resourceController = {
  list: asyncHandler(async (req: Request, res: Response) => sendOk(res, await resourceService.list(req.params.resource, req.validatedQuery ?? req.query, auth(req)))),
  get: asyncHandler(async (req: Request, res: Response) => sendOk(res, await resourceService.get(req.params.resource, Number(req.params.id), auth(req)))),
  create: asyncHandler(async (req: Request, res: Response) => sendOk(res, await resourceService.create(req.params.resource, req.body, auth(req)), 201)),
  update: asyncHandler(async (req: Request, res: Response) => sendOk(res, await resourceService.update(req.params.resource, Number(req.params.id), req.body, auth(req)))),
  remove: asyncHandler(async (req: Request, res: Response) => { await resourceService.remove(req.params.resource, Number(req.params.id), auth(req)); res.status(200).json({ success:true, data:{ message:"Record deleted" } }); })
};
