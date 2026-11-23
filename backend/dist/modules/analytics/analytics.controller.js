"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsRouter = void 0;
const express_1 = require("express");
const analytics_service_1 = require("./analytics.service");
const response_1 = require("../../core/response");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const enums_1 = require("../../core/enums");
exports.analyticsRouter = (0, express_1.Router)();
exports.analyticsRouter.use(auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]));
exports.analyticsRouter.get('/overview', async (req, res, next) => {
    try {
        const data = await analytics_service_1.AnalyticsService.getOverview();
        return response_1.ResponseUtil.success(res, data, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=analytics.controller.js.map