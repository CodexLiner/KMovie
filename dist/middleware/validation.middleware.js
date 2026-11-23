"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
const zod_1 = require("zod");
const errors_1 = require("../core/errors");
function validate(schema) {
    return (req, res, next) => {
        try {
            req.body = schema.parse(req.body);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const issues = error.issues.map((i) => ({
                    field: i.path.join('.'),
                    issue: i.message,
                }));
                return next(new errors_1.ValidationError('Request validation failed', issues));
            }
            next(error);
        }
    };
}
//# sourceMappingURL=validation.middleware.js.map