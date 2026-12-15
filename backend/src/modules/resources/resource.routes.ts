import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../utils";
import { idParamSchema, listQuerySchema, resourceParamSchema } from "./resource.schemas";
import { schemas } from "./resource.config";
import { resourceController } from "./resource.controller";

const router = Router();
router.use(authenticate);
router.get("/:resource", validate(resourceParamSchema, "params"), validate(listQuerySchema, "query"), resourceController.list);
router.get("/:resource/:id", validate(idParamSchema, "params"), resourceController.get);
router.post("/:resource", validate(resourceParamSchema, "params"), (req, res, next) => {
  const schema = schemas[req.params.resource];
  if (!schema) return next();
  return validate(schema)(req, res, next);
}, resourceController.create);
router.patch("/:resource/:id", validate(idParamSchema, "params"), (req, res, next) => {
  const schema = schemas[req.params.resource];
  if (!schema) return next();
  return validate(schema.partial())(req, res, next);
}, resourceController.update);
router.delete("/:resource/:id", validate(idParamSchema, "params"), resourceController.remove);
export default router;
