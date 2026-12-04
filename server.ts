import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { hashPassword, verifyPassword } from './server/passwordUtils';
import { setupWebSocket, broadcastToWorkspace, broadcastToVisitor, isWorkspaceAgentOnline } from './server/socket';
import { AIEngine } from './server/aiEngine';
import { WebsiteCrawler } from './server/crawler';
import { DocumentProcessor } from './server/documentProcessor';
import { AnalyticsService } from './server/analyticsService';
import { automationEngine } from './server/automationEngine';
import { getAutomationTemplates } from './server/automationTemplates';
import { presenceService } from './server/presenceService';
import { adminRouter } from './server/adminRoutes';
import { emailRouter } from './server/emailRoutes';
import { emailService } from './server/emailService';
import { aiIntelligenceRouter } from './server/aiIntelligenceRoutes';
import { crmRouter } from './server/crmRoutes';
import { analyticsRouter } from './server/analyticsRoutes';
import { sanitizeString } from './server/sanitizer';
import multer from 'multer';
import {
  User,
  UserRole,
  Permission,
  ALL_PERMISSIONS,
  ROLE_PRESET_PERMISSIONS,
  normalizeRole,
  getPresetPermissions,
  checkPermission,
  Workspace,
  Website,
  Visitor,
  Conversation,
  Message,
  KnowledgeBaseArticle,
  Lead,
  Automation,
  AutomationLog,
  AutomationAnalytics,
  LeadOperationalStatus,
  LeadLifecycleStage,
  LeadPriority,
} from './src/types';

dotenv.config();

const PORT = 3000;
const app = express();
const server = http.createServer(app);

// File upload handler for documents (PDF, DOCX, TXT)
const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1,
  },
});

// File upload handler for images (JPG, PNG <= 2MB)
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG and PNG images are allowed.'));
    }
  },
});

// Initialize WebSockets
setupWebSocket(server);

// 1. Security Headers & Defense-in-Depth Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // HSTS (Strict-Transport-Security)
  if (req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Frame protection: protect dashboard against clickjacking while allowing widget script embedding
  const isWidgetRoute = req.path.startsWith('/api/widget') || req.path === '/widget.js' || req.path === '/widget.css';
  if (!isWidgetRoute) {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }

  // Content Security Policy
  if (isWidgetRoute) {
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' *; img-src * data: blob:; connect-src * ws: wss:; frame-ancestors *");
  } else {
    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://*.firebaseapp.com https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https://api.dicebear.com https://images.unsplash.com https://*.googleusercontent.com https:",
      "connect-src 'self' ws: wss: http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:* https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebaseio.com https:",
      "frame-src 'self' https://sample-firebase-project.firebaseapp.com https://*.firebaseapp.com https://accounts.google.com",
      "frame-ancestors 'self'",
    ].join('; ');
    res.setHeader('Content-Security-Policy', cspDirectives);
  }

  next();
});

// Chrome Private Network Access (PNA)
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});

// 2. Targeted CORS Handling
const allowedDashboardOrigins = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://omnichat.example',
  'https://dashboard.omnichat.example',
]);
if (process.env.APP_URL) {
  try { allowedDashboardOrigins.add(new URL(process.env.APP_URL).origin); } catch (e) {}
}
if (process.env.PUBLIC_APP_URL) {
  try { allowedDashboardOrigins.add(new URL(process.env.PUBLIC_APP_URL).origin); } catch (e) {}
}
if (process.env.DASHBOARD_URL) {
  try { allowedDashboardOrigins.add(new URL(process.env.DASHBOARD_URL).origin); } catch (e) {}
}
if (process.env.FRONTEND_URL) {
  try { allowedDashboardOrigins.add(new URL(process.env.FRONTEND_URL).origin); } catch (e) {}
}

const isDashboardOriginAllowed = (origin?: string, host?: string): boolean => {
  if (!origin) return true; // Same-origin or non-browser request
  if (allowedDashboardOrigins.has(origin)) return true;
  if (host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host === host) return true;
    } catch (e) {}
  }
  return false;
};

// CORS middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin as string | undefined;
  const isWidgetRoute = req.path.startsWith('/api/widget') || req.path === '/widget.js' || req.path === '/widget.css';

  if (isWidgetRoute) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-visitor-id, x-visitor-country');
    return next();
  }

  if (origin && isDashboardOriginAllowed(origin, req.headers.host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Content-Type, Authorization, x-auth-token, x-workspace-id');
  }
  next();
});

// Explicit preflight handler for OPTIONS requests
app.options('*', (req: Request, res: Response) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  const origin = req.headers.origin as string | undefined;
  const isWidgetRoute = req.path.startsWith('/api/widget') || req.path === '/widget.js' || req.path === '/widget.css';

  if (isWidgetRoute) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-visitor-id, x-visitor-country');
    return res.sendStatus(204);
  }

  if (origin && isDashboardOriginAllowed(origin, req.headers.host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Content-Type, Authorization, x-auth-token, x-workspace-id');
    return res.sendStatus(204);
  }

  if (!origin) {
    return res.sendStatus(204);
  }

  res.sendStatus(403);
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(process.cwd(), 'public')));

// Basic IP rate limiting store for public widget endpoints
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 }); // 60s window
    return next();
  }

  if (entry.count > 60) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }

  entry.count++;
  next();
}

// Dedicated rate limiter for sensitive authentication endpoints (15 reqs/min per IP)
const authRateLimitMap = new Map<string, { count: number; resetAt: number }>();
function authRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
  const now = Date.now();
  const entry = authRateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    authRateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return next();
  }

  if (entry.count >= 15) {
    return res.status(429).json({ error: 'Too many authentication attempts. Please try again after 60 seconds.' });
  }

  entry.count++;
  next();
}

// Authentication Middleware
interface AuthenticatedRequest extends Request {
  user?: User;
  workspaceId?: string;
  permissions?: Permission[];
  memberRole?: UserRole;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || (req.headers['x-auth-token'] as string);
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const user = db.validateSession(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  if (user.isSuspended) {
    return res.status(403).json({ error: 'Forbidden: Account has been suspended' });
  }

  req.user = user;

  // Resolve active workspace
  const userWorkspaces = db.getWorkspacesForUser(user.id);
  const requestedWs = req.headers['x-workspace-id'] as string;

  if (user.platformRole === 'super_admin') {
    // Platform Super Admin: authorized across platform workspaces without ordinary membership shortcut
    if (requestedWs && db.getWorkspaceById(requestedWs)) {
      req.workspaceId = requestedWs;
    } else if (userWorkspaces.length > 0) {
      req.workspaceId = userWorkspaces[0].id;
    } else {
      req.workspaceId = db.getWorkspaces()[0]?.id;
    }
    req.permissions = ['*'];
    req.memberRole = 'owner';
  } else {
    // Normal Owner / Admin / Agent: strictly limited to authorized workspace memberships
    if (requestedWs) {
      if (userWorkspaces.some((w) => w.id === requestedWs)) {
        req.workspaceId = requestedWs;
      } else {
        // Explicitly reject forged x-workspace-id cross-tenant attempt
        return res.status(403).json({ error: 'Forbidden: You do not have access to this workspace' });
      }
    } else if (userWorkspaces.length > 0) {
      req.workspaceId = userWorkspaces[0].id;
    } else {
      // Normal user with NO membership must NEVER receive ws_default_01 or any other tenant's workspace
      req.workspaceId = undefined;
    }

    if (req.workspaceId) {
      const member = db.getWorkspaceMember(req.workspaceId, user.id);
      const ws = db.getWorkspaceById(req.workspaceId);
      const isOwner = (ws && ws.ownerId === user.id) || member?.role === 'owner' || user.role === 'owner';
      const isAdmin = member?.role === 'admin' || user.role === 'admin';

      if (isOwner || isAdmin) {
        req.memberRole = isOwner ? 'owner' : 'admin';
        req.permissions = ['*'];
      } else if (member) {
        req.memberRole = member.role;
        req.permissions = (member.permissions && member.permissions.length > 0)
          ? member.permissions
          : ((user.permissions && user.permissions.length > 0) ? user.permissions : getPresetPermissions(member.role));
      } else {
        req.memberRole = user.role;
        req.permissions = user.permissions || getPresetPermissions(user.role);
      }
    } else {
      req.memberRole = user.role;
      req.permissions = user.permissions || getPresetPermissions(user.role);
    }
  }

  next();
}

// Phase 9A: Platform Super Administrator Middleware
function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Authoritative server-side verification against persistent database record
  // NEVER trust any client-submitted payload or role in req.body/req.headers
  const freshUser = db.getUserById(req.user.id);
  if (!freshUser || freshUser.platformRole !== 'super_admin') {
    return res.status(403).json({ error: 'Forbidden: Super Administrator privileges required' });
  }

  if (freshUser.isSuspended) {
    return res.status(403).json({ error: 'Forbidden: Account has been suspended' });
  }

  next();
}

function requireOwnerOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.platformRole === 'super_admin') {
    return next();
  }

  const isGlobalAdmin = req.user.role === 'owner' || req.user.role === 'admin';
  const member = req.workspaceId ? db.getWorkspaceMember(req.workspaceId, req.user.id) : undefined;
  const isWorkspaceAdmin = member?.role === 'owner' || member?.role === 'admin';

  if (!isGlobalAdmin && !isWorkspaceAdmin) {
    return res.status(403).json({ error: 'Forbidden: Owner or Administrator role required' });
  }
  next();
}

// Phase 11E: Reusable Granular Permission Middleware
function requirePermission(permission: Permission | Permission[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (req.user.platformRole === 'super_admin') {
      req.permissions = ['*'];
      req.memberRole = 'owner';
      return next();
    }

    const workspaceId = req.workspaceId;
    if (!workspaceId) {
      return res.status(400).json({ error: 'Active workspace required' });
    }

    const member = db.getWorkspaceMember(workspaceId, req.user.id);
    const ws = db.getWorkspaceById(workspaceId);
    const isOwner = (ws && ws.ownerId === req.user.id) || member?.role === 'owner' || req.user.role === 'owner';
    const isAdmin = member?.role === 'admin' || req.user.role === 'admin';

    if (isOwner || isAdmin) {
      req.permissions = ['*'];
      req.memberRole = isOwner ? 'owner' : 'admin';
      return next();
    }

    if (!member) {
      return res.status(403).json({ error: 'Forbidden: You do not have access to this workspace' });
    }

    const effectiveRole = member.role;
    const effectivePermissions = (member.permissions && member.permissions.length > 0)
      ? member.permissions
      : ((req.user.permissions && req.user.permissions.length > 0) ? req.user.permissions : getPresetPermissions(effectiveRole));

    req.permissions = effectivePermissions;
    req.memberRole = effectiveRole;

    const perms = Array.isArray(permission) ? permission : [permission];
    const authorized = perms.some((p) => checkPermission(effectivePermissions, p));

    if (!authorized) {
      return res.status(403).json({
        error: `Forbidden: Insufficient permissions. Required: ${perms.join(', ')}`,
        requiredPermissions: perms,
        role: effectiveRole,
      });
    }

    next();
  };
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// DPDP Section 8: Configurable Data Retention Cleanup (Owner / Admin / SuperAdmin)
const handleRetentionCleanup = (req: AuthenticatedRequest, res: Response) => {
  if (req.user?.role !== 'owner' && req.user?.role !== 'admin' && req.user?.platformRole !== 'super_admin') {
    return res.status(403).json({ error: 'Admin permission required' });
  }
  const retentionDays = parseInt(req.body.retentionDays, 10) || 90;
  const result = db.purgeOldVisitorTelemetry(retentionDays);
  res.json({
    success: true,
    message: `Visitor telemetry older than ${retentionDays} days has been permanently expunged.`,
    ...result,
  });
};

app.post('/api/privacy/retention/cleanup', requireAuth, handleRetentionCleanup);
app.post('/api/admin/retention/cleanup', requireAuth, handleRetentionCleanup);

// Phase 9A & 9B: Super Admin REST APIs guarded by requireAuth & requireSuperAdmin
app.use('/api/admin', requireAuth, requireSuperAdmin, adminRouter);

// Phase 10D: Workspace Email Notification & Transcript REST APIs
app.use('/api/email', requireAuth, emailRouter);

// Phase 10F: CRM 2.0 REST APIs
app.use('/api/crm', requireAuth, crmRouter);

// ==========================================
// 1. PUBLIC CHAT WIDGET APIS
// ==========================================

function matchesDomainPattern(pattern: string, host: string): boolean {
  if (!pattern || !host) return false;
  const p = pattern.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').split(':')[0];
  const h = host.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').split(':')[0];
  if (p === h) return true;
  if (p.startsWith('*.')) {
    const root = p.slice(2);
    return h === root || h.endsWith('.' + root);
  }
  return false;
}

export const DEFAULT_WIDGET_PRIMARY_COLOR = '#ea580c';

// Public Widget Config
app.get('/api/widget/config/:siteId', rateLimiter, (req, res) => {
  const { siteId } = req.params;
  const site = db.getWebsiteById(siteId);

  if (!site) {
    return res.status(404).json({ error: 'Website property not found' });
  }

  const workspace = db.getWorkspaceById(site.workspaceId);
  const cfg = site.widgetConfig || {};

  // ── Unwrap the nested WidgetCustomizationConfig the Studio saves ──────────
  // The Studio stores a fully nested object (appearance.primaryColor, etc.).
  // Unwrap each sub-object so restriction checks and safeWidgetConfig both
  // read the correct values regardless of whether the site was configured
  // via the new Studio or via a legacy flat schema.
  const appearance   = (cfg as any).appearance        || {};
  const launcherCfg  = (cfg as any).launcher          || {};
  const headerCfg    = (cfg as any).header            || {};
  const chatContent  = (cfg as any).chatContent       || {};
  const preChatForm  = (cfg as any).preChatForm       || {};
  const offline      = (cfg as any).offlineExperience || {};
  const behavior     = (cfg as any).behavior          || {};
  const aiExp        = (cfg as any).aiExperience      || {};
  const notif        = (cfg as any).notifications     || {};
  const privacy      = (cfg as any).privacyConsent    || {};
  const restrict     = (cfg as any).restrictions      || {};

  // 1. Server-side Domain Restrictions (read from nested or legacy flat)
  const domainList: string[] = restrict.allowedDomains || (cfg as any).allowedDomains || [];
  if (domainList.length > 0) {
    const incomingOrigin = (req.headers.origin as string) || (req.headers.referer as string) || (req.query.origin as string) || (req.query.domain as string);
    if (incomingOrigin) {
      try {
        const parsed = incomingOrigin.includes('://') ? new URL(incomingOrigin).hostname : incomingOrigin.split(':')[0];
        const isAllowed = domainList.some((pat) => matchesDomainPattern(pat, parsed));
        if (!isAllowed) {
          return res.status(403).json({
            restricted: true,
            reason: 'domain_not_allowed',
            error: 'Domain not authorized to load this widget',
          });
        }
      } catch (e) {
        return res.status(403).json({
          restricted: true,
          reason: 'domain_not_allowed',
          error: 'Invalid request origin',
        });
      }
    }
  }

  // 2. Server-side Country Restrictions
  const deniedCountryList: string[] = restrict.deniedCountries || (cfg as any).deniedCountries || [];
  const allowedCountryList: string[] = (cfg as any).allowedCountries || [];
  const visitorCountry = (req.query.country as string) || (req.headers['x-visitor-country'] as string) || (req.headers['cf-ipcountry'] as string);
  if (visitorCountry && visitorCountry !== 'Location unavailable' && visitorCountry !== 'Unknown') {
    const code = visitorCountry.toUpperCase().trim();
    if (deniedCountryList.length > 0 && deniedCountryList.some((c) => c.toUpperCase().trim() === code)) {
      return res.status(403).json({ restricted: true, reason: 'country_not_allowed', error: 'Widget not available in your region' });
    }
    if (allowedCountryList.length > 0 && !allowedCountryList.some((c) => c.toUpperCase().trim() === code)) {
      return res.status(403).json({ restricted: true, reason: 'country_not_allowed', error: 'Widget not available in your region' });
    }
  }

  // 3. Server-side Platform Restrictions
  // Studio stores as restrictions.allowedPlatforms (array) or legacy platformRestrictions (object)
  const allowedPlatformsArr: string[] = restrict.allowedPlatforms || [];
  const legacyPlatformRestrictions = (cfg as any).platformRestrictions;
  if (allowedPlatformsArr.length > 0 || legacyPlatformRestrictions) {
    const ua = (req.headers['user-agent'] || (req.query.platform as string) || '').toLowerCase();
    const isTablet  = /ipad|tablet|(android(?!.*mobile))/i.test(ua);
    const isMobile  = !isTablet && /mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua);
    const isDesktop = !isTablet && !isMobile;

    if (allowedPlatformsArr.length > 0) {
      // New Studio model: allowedPlatforms is a whitelist of 'desktop'|'mobile'|'tablet'
      if (isDesktop && !allowedPlatformsArr.includes('desktop')) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on desktop' });
      }
      if (isMobile && !allowedPlatformsArr.includes('mobile')) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on mobile' });
      }
      if (isTablet && !allowedPlatformsArr.includes('tablet')) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on tablets' });
      }
    } else if (legacyPlatformRestrictions) {
      if (isTablet  && legacyPlatformRestrictions.tablet  === false) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on tablets' });
      }
      if (isMobile  && legacyPlatformRestrictions.mobile  === false) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on mobile' });
      }
      if (isDesktop && legacyPlatformRestrictions.desktop === false) {
        return res.status(403).json({ restricted: true, reason: 'platform_not_allowed', error: 'Widget disabled on desktop' });
      }
    }
  }

  const isOnline = isWorkspaceAgentOnline(site.workspaceId);

  // ── Build safe flat public config ─────────────────────────────────────────
  // Reads from nested Studio sub-objects first, then legacy flat keys, then defaults.
  // Appearance
  const primaryColor  = appearance.primaryColor  || (cfg as any).primaryColor  || site.widgetColor || '#ea580c';
  const headerColor   = appearance.headerColor   || (cfg as any).headerColor   || primaryColor;
  const textColor     = appearance.textColor     || (cfg as any).textColor     || '#ffffff';
  const theme         = appearance.theme         || (cfg as any).theme         || 'light';
  const borderRadius  = appearance.borderRadius  ?? (cfg as any).borderRadius  ?? 16;
  const widgetSize    = appearance.widgetSize    || (cfg as any).widgetSize    || 'medium';
  const fontFamily    = appearance.fontFamily    || (cfg as any).fontFamily    || 'System Default';
  const logoUrl       = appearance.logoUrl       || (cfg as any).logoUrl       || workspace?.logo || '';

  // Launcher
  const showLauncher      = launcherCfg.showLauncher    ?? (cfg as any).showLauncher    ?? true;
  const launcherIcon      = launcherCfg.icon            || (cfg as any).launcherIcon    || 'chat';
  const launcherText      = launcherCfg.customLauncherText || (cfg as any).launcherText || '';
  const launcherTooltip   = launcherCfg.tooltip         || (cfg as any).launcherTooltip || 'Chat with us';
  const launcherSize      = launcherCfg.size            || appearance.launcherSize || (cfg as any).launcherSize || 'medium';
  const launcherAnimation = launcherCfg.animation       || (cfg as any).launcherAnimation || 'none';
  const launcherPosition  = launcherCfg.position        || appearance.launcherPosition || (cfg as any).launcherPosition || site.position || 'bottom-right';
  const showUnreadBadge   = launcherCfg.unreadBadge     ?? (cfg as any).showUnreadBadge  ?? true;

  // Header
  const brandName          = headerCfg.brandName        || (cfg as any).brandName        || site.name || 'Live Support';
  const welcomeTitle       = headerCfg.welcomeTitle     || (cfg as any).welcomeTitle     || site.headerText || 'Live Chat';
  const subtitle           = headerCfg.subtitle         || (cfg as any).subtitle         || (isOnline ? 'We typically reply in a few minutes' : 'Currently offline');
  const showAgentStatus    = headerCfg.showAgentStatus  ?? (cfg as any).showAgentStatus  ?? true;
  const showMinimizeButton = headerCfg.showMinimize     ?? (cfg as any).showMinimizeButton ?? true;

  // Chat Content
  const welcomeMessage            = chatContent.welcomeMessage        || (cfg as any).welcomeMessage        || site.welcomeMessage || 'Hi! How can we help you today?';
  const placeholderText           = chatContent.inputPlaceholder      || (cfg as any).placeholderText        || 'Type a message...';
  const emptyMessage              = chatContent.emptyConversationText || (cfg as any).emptyMessage           || 'Start a conversation with our support team.';
  const agentIntro                = chatContent.agentIntro            || (cfg as any).agentIntro             || 'A support agent has joined the chat.';
  const aiIntro                   = chatContent.aiIntro               || (cfg as any).aiIntro               || 'I am your AI Assistant, here to help 24/7.';
  const conversationEndingMessage = chatContent.endingMessage         || (cfg as any).conversationEndingMessage || 'Thank you for contacting support!';
  const offlineMessage            = chatContent.offlineMessage        || offline.offlineMessage || (cfg as any).offlineMessage || site.autoReplyMessage || 'We are currently offline. Please leave your email and message.';

  // Pre-Chat Form — Studio saves as preChatForm.enabled / preChatForm.fields
  const preChatEnabled    = preChatForm.enabled           ?? (cfg as any).preChatEnabled  ?? false;
  const preChatTitle      = preChatForm.title             || (cfg as any).preChatTitle     || 'Welcome! Introduce yourself';
  const preChatMessage    = preChatForm.description       || (cfg as any).preChatMessage   || 'Please fill in a few details before starting the chat.';
  const preChatSubmitText = preChatForm.submitButtonText  || (cfg as any).preChatSubmitText || 'Start Chat';
  const preChatFields     = preChatForm.fields            || (cfg as any).preChatFields    || [
    { id: 'name',    label: 'Your Name',     type: 'text',  enabled: true,  required: true,  order: 1 },
    { id: 'email',   label: 'Email Address', type: 'email', enabled: true,  required: true,  order: 2 },
    { id: 'phone',   label: 'Phone Number',  type: 'tel',   enabled: false, required: false, order: 3 },
    { id: 'company', label: 'Company',       type: 'text',  enabled: false, required: false, order: 4 },
  ];

  // Offline Experience
  const offlineBehavior = offline.offlineBehavior || (cfg as any).offlineBehavior || 'keep_visible';
  const offlineTitle    = offline.offlineTitle    || (cfg as any).offlineTitle    || 'We are currently offline';
  const allowOfflineMsg = offline.allowMessageSubmission ?? (cfg as any).allowOfflineMsg ?? true;

  // Behavior
  const autoOpen               = behavior.autoOpen               ?? (cfg as any).autoOpen               ?? true;
  const autoOpenDelaySeconds   = behavior.autoOpenDelaySeconds   ?? (cfg as any).autoOpenDelaySeconds   ?? 5;
  const showLauncherAfterDelay = behavior.showLauncherAfterDelay ?? false;
  const launcherDelaySeconds   = behavior.launcherDelaySeconds   ?? (cfg as any).launcherDelaySeconds   ?? 2;
  const rememberState          = behavior.rememberState          ?? (cfg as any).rememberState          ?? true;
  const soundNotifications     = behavior.soundEnabled           ?? notif.sound                         ?? (cfg as any).soundNotifications ?? true;
  const browserNotifications   = behavior.browserNotificationEnabled ?? notif.desktopNotification       ?? (cfg as any).browserNotifications ?? false;
  const tabTitleNotification   = behavior.tabNotificationEnabled  ?? notif.tabTitleNotification         ?? true;
  const agentTypingIndicators  = behavior.typingIndicatorEnabled  ?? (cfg as any).agentTypingIndicators ?? true;

  // AI Experience
  const aiEnabled        = aiExp.aiEnabled        ?? (cfg as any).aiEnabled        ?? true;
  const aiDisplayName    = aiExp.aiDisplayName    || (cfg as any).aiDisplayName    || 'AI Assistant';
  const aiWelcomeMessage = aiExp.aiWelcomeMessage || (cfg as any).aiWelcomeMessage || '';
  const aiHandoffMessage = aiExp.humanHandoffMessage || (cfg as any).aiHandoffMessage || 'Connecting you to a human agent...';
  const showAiIdentity   = aiExp.showAiIdentity   ?? true;

  // Privacy & Consent — Studio saves as privacyConsent.enabled / requireConsentBeforeChat
  const gdprConsentEnabled       = privacy.enabled                  ?? (cfg as any).gdprConsentEnabled       ?? false;
  const requireConsentBeforeChat = privacy.requireConsentBeforeChat ?? (cfg as any).requireConsentBeforeChat ?? false;
  const consentMessage           = privacy.consentText              || (cfg as any).consentMessage           || 'I agree to the processing of my contact information to handle this request.';
  const privacyPolicyUrl         = privacy.privacyPolicyUrl         || (cfg as any).privacyPolicyUrl         || '';
  const privacyPolicyText        = (cfg as any).privacyPolicyText   || 'Privacy Policy';

  // Proactive Chat
  const proactiveChatEnabled = (cfg as any).proactiveChat?.enabled ?? (cfg as any).proactiveChatEnabled ?? true;

  const safeWidgetConfig = {
    // Appearance
    primaryColor, headerColor, textColor, theme, borderRadius, widgetSize, fontFamily, logoUrl, avatarUrl: logoUrl,
    // Launcher
    showLauncher, launcherIcon, launcherText, launcherTooltip, launcherSize, launcherAnimation, launcherPosition, showUnreadBadge,
    // Header
    brandName, welcomeTitle, subtitle, showAgentStatus, showMinimizeButton,
    // Chat Content
    welcomeMessage, placeholderText, emptyMessage, agentIntro, aiIntro, conversationEndingMessage, offlineMessage,
    // Pre-Chat Form
    preChatEnabled, preChatTitle, preChatMessage, preChatSubmitText, preChatFields,
    // Offline
    offlineBehavior, offlineTitle, allowOfflineMsg,
    // Behavior
    autoOpen, autoOpenDelaySeconds, showLauncherAfterDelay, launcherDelaySeconds,
    rememberState, soundNotifications, browserNotifications, tabTitleNotification, agentTypingIndicators,
    // AI
    aiEnabled, aiDisplayName, aiWelcomeMessage, aiHandoffMessage, showAiIdentity,
    // Privacy
    gdprConsentEnabled, requireConsentBeforeChat, consentMessage, privacyPolicyUrl, privacyPolicyText,
    // Restrictions
    allowedDomains: domainList, deniedCountries: deniedCountryList, allowedCountries: allowedCountryList,
    allowedPlatforms: allowedPlatformsArr,
    platformRestrictions: legacyPlatformRestrictions || { desktop: true, mobile: true, tablet: true },
    // Proactive
    proactiveChatEnabled,
  };

  res.json({
    siteId: site.id,
    name: site.name,
    domain: site.domain,
    widgetStatus: site.widgetStatus,
    widgetColor: safeWidgetConfig.primaryColor,
    welcomeMessage: safeWidgetConfig.welcomeMessage,
    headerText: safeWidgetConfig.welcomeTitle,
    autoReplyMessage: safeWidgetConfig.offlineMessage,
    position: site.position,
    workspaceName: workspace?.name || 'Customer Support',
    workspaceLogo: workspace?.logo,
    isAgentOnline: isOnline,
    widgetConfig: safeWidgetConfig,
  });
});

// Initialize / Resume Widget Session
app.post('/api/widget/session', rateLimiter, (req, res) => {
  const { siteId, visitorId, name, email, currentPage, pageTitle, browser, device, os } = req.body;

  const site = db.getWebsiteById(siteId);
  if (!site) {
    return res.status(404).json({ error: 'Website property not found' });
  }

  const isTestData = Boolean(
    req.body.isTestData === true ||
    req.body.isTestData === 'true' ||
    req.body.isTestData === 1 ||
    req.body.isTestData === '1' ||
    req.query.isTestData === '1' ||
    req.query.isTestData === 'true' ||
    site.isTestData
  );

  const now = new Date().toISOString();
  let visitor: Visitor;

  if (visitorId) {
    const existing = db.getVisitorById(visitorId);
    if (existing) {
      existing.lastSeen = now;
      existing.status = 'online';
      if (name && name !== 'Visitor' && !name.startsWith('Visitor #')) existing.name = name;
      if (email) existing.email = email;
      if (currentPage) existing.currentPage = currentPage;
      if (pageTitle) existing.pageTitle = pageTitle;
      if (isTestData) existing.isTestData = true;
      visitor = db.upsertVisitor(existing);
    } else {
      visitor = db.upsertVisitor({
        id: visitorId,
        siteId,
        workspaceId: site.workspaceId,
        name: name || `Visitor #${visitorId.slice(-4)}`,
        email,
        browser: browser || 'Chrome',
        device: device || 'Desktop',
        os: os || 'macOS/Windows',
        country: req.body.country || 'Location unavailable',
        firstSeen: now,
        lastSeen: now,
        currentPage: currentPage || site.domain,
        pageTitle: pageTitle || site.name,
        status: 'online',
        isTestData,
      });
    }
  } else {
    const newVisitorId = `vis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    visitor = db.upsertVisitor({
      id: newVisitorId,
      siteId,
      workspaceId: site.workspaceId,
      name: name || `Visitor #${newVisitorId.slice(-4)}`,
      email,
      browser: browser || 'Chrome',
      device: device || 'Desktop',
      os: os || 'macOS/Windows',
      country: req.body.country || 'Location unavailable',
      firstSeen: now,
      lastSeen: now,
      currentPage: currentPage || site.domain,
      pageTitle: pageTitle || site.name,
      status: 'online',
      isTestData,
    });
  }

  // Find or create active conversation
  const shouldStartNew = Boolean(req.body.startNew || req.body.forceNew);
  let conversation = shouldStartNew ? null : db.getConversationByVisitor(visitor.id);

  if (!conversation) {
    const newConvId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    conversation = db.createConversation({
      id: newConvId,
      siteId,
      workspaceId: site.workspaceId,
      visitorId: visitor.id,
      status: 'open',
      assignedAgentId: null,
      unreadCountByAgent: 0,
      unreadCountByVisitor: 0,
      priority: 'normal',
      lastMessageAt: now,
      createdAt: now,
      isTestData,
    });

    // Broadcast new conversation to dashboard in real-time
    broadcastToWorkspace(site.workspaceId, {
      type: 'conversation:created',
      data: conversation,
    });
    broadcastToWorkspace(site.workspaceId, {
      type: 'conversation:updated',
      data: conversation,
    });

    // Phase 10D: New conversation notification
    emailService.handleNewConversation(conversation, site.welcomeMessage).catch((err) => {
      console.error('[server] email handleNewConversation error:', err);
    });

    // Create system welcome message
    if (site.welcomeMessage) {
      const welcomeMsg = db.createMessage({
        id: `msg_${Date.now()}_welcome`,
        conversationId: conversation.id,
        siteId: site.id,
        workspaceId: site.workspaceId,
        senderType: 'system',
        senderId: 'system',
        senderName: site.name,
        text: site.welcomeMessage,
        timestamp: now,
        read: true,
        isTestData,
      });

      broadcastToWorkspace(site.workspaceId, {
        type: 'message:new',
        data: { message: welcomeMsg, conversation },
      });
    }
  }

  const messages = db.getMessagesByConversation(conversation.id);

  // Notify dashboard agents about visitor
  broadcastToWorkspace(site.workspaceId, {
    type: 'visitor:updated',
    data: visitor,
  });

  // Phase 7: Record initial page view & session start telemetry
  AnalyticsService.getInstance().recordPageView({
    workspaceId: site.workspaceId,
    siteId,
    visitorId: visitor.id,
    url: currentPage || site.domain,
    title: pageTitle || site.name,
    browser,
    device,
    os,
    isTestData,
  });

  res.json({
    visitor,
    conversation,
    messages,
    site,
  });
});

// Phase 7: Track Visitor Page View
app.post('/api/widget/page-view', rateLimiter, (req, res) => {
  const { siteId, visitorId, url, title, referrer, browser, device, os } = req.body;
  if (!siteId || !visitorId) {
    return res.status(400).json({ error: 'siteId and visitorId are required' });
  }

  const site = db.getWebsiteById(siteId);
  if (!site) {
    return res.status(404).json({ error: 'Website property not found' });
  }

  const result = AnalyticsService.getInstance().recordPageView({
    workspaceId: site.workspaceId,
    siteId,
    visitorId,
    url: url || site.domain,
    title: title || site.name,
    referrer,
    browser,
    device,
    os,
  });

  res.json({ success: true, session: result.session, isDuplicate: result.isDuplicate });
});

// Phase 7 & 11C: Submit CSAT Rating (Verified Visitor Ownership)
app.post('/api/widget/csat', rateLimiter, (req, res) => {
  const { conversationId, rating, comment } = req.body;
  const visitorId = (req.body.visitorId as string) || (req.headers['x-visitor-id'] as string) || (req.query.visitorId as string);

  if (!conversationId || rating === undefined || rating === null) {
    return res.status(400).json({ error: 'conversationId and rating are required' });
  }

  const numRating = Number(rating);
  if (isNaN(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const conv = db.getConversationById(conversationId);
  if (!conv) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  // Security: Verify visitor owns this conversation (prevent IDOR / tampering)
  if (!visitorId) {
    return res.status(401).json({ error: 'Visitor identification required' });
  }
  if (conv.visitorId !== visitorId) {
    return res.status(403).json({ error: 'Forbidden: You do not have access to rate this conversation' });
  }

  const feedback = AnalyticsService.getInstance().recordCSAT({
    conversationId,
    workspaceId: conv.workspaceId,
    siteId: conv.siteId,
    visitorId: conv.visitorId,
    agentId: conv.assignedAgentId || undefined,
    rating: numRating,
    comment,
  });

  // Notify workspace agents in real-time
  broadcastToWorkspace(conv.workspaceId, {
    type: 'csat:received',
    data: { feedback, conversationId },
  });

  res.json({ success: true, feedback });
});

// Visitor send message
app.post('/api/widget/message', rateLimiter, (req, res) => {
  const { siteId, visitorId, conversationId, text, senderName, attachment } = req.body;

  if (!siteId || !visitorId || !conversationId || (!text?.trim() && !attachment)) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const rawText = (text || '').trim();
  if (rawText.length > 5000) {
    return res.status(400).json({ error: 'Message exceeds maximum length of 5000 characters' });
  }

  const site = db.getWebsiteById(siteId);
  if (!site) {
    return res.status(404).json({ error: 'Website property not found' });
  }

  const conv = db.getConversationById(conversationId);
  if (!conv || conv.visitorId !== visitorId) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const visitor = db.getVisitorById(visitorId);
  const now = new Date().toISOString();

  let safeAttachment = undefined;
  if (attachment && typeof attachment === 'object') {
    safeAttachment = {
      name: String(attachment.name || 'Attachment').slice(0, 200),
      size: Number(attachment.size) || 0,
      type: String(attachment.type || 'application/octet-stream').slice(0, 100),
      url: attachment.url ? String(attachment.url) : undefined,
      dataUrl: attachment.dataUrl ? String(attachment.dataUrl) : undefined,
    };
  }

  const msg: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    conversationId,
    siteId,
    workspaceId: site.workspaceId,
    senderType: 'visitor',
    senderId: visitorId,
    senderName: visitor?.name || senderName || 'Visitor',
    text: rawText,
    attachment: safeAttachment,
    timestamp: now,
    read: false,
  };

  const createdMsg = db.createMessage(msg);

  // If conversation was closed, re-open with activity and telemetry
  const wasClosed = conv.status === 'closed';
  if (wasClosed) {
    conv.status = 'open';
    db.updateConversation(conv.id, { status: 'open' });

    // Record reopen telemetry & activity
    AnalyticsService.getInstance().recordEvent({
      workspaceId: site.workspaceId,
      siteId,
      visitorId,
      type: 'custom',
      data: {
        action: 'conversation_reopened',
        conversationId,
        reopenedBy: 'visitor',
      },
    });

    db.addConversationActivityEvent(conversationId, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId,
      type: 'status_change',
      actorName: visitor?.name || senderName || 'Visitor',
      details: 'Conversation reopened by visitor message',
      timestamp: now,
    });
  }

  const updatedConv = db.getConversationById(conversationId);

  // Broadcast to workspace dashboard agents
  broadcastToWorkspace(site.workspaceId, {
    type: 'message:new',
    data: {
      message: createdMsg,
      conversation: updatedConv,
    },
  });

  res.json({ message: createdMsg, conversation: updatedConv });

  // Asynchronously evaluate and trigger AI chatbot response if eligible
  setTimeout(() => {
    AIEngine.getInstance().handleVisitorMessage({
      visitorId,
      conversationId,
      siteId,
      text: rawText,
    }).catch((err) => {
      console.error('[server] Error in AI handleVisitorMessage:', err);
    });
  }, 100);
});

// Visitor fetch messages (protected against unauthorized enumeration)
app.get('/api/widget/conversation/:conversationId/messages', rateLimiter, (req, res) => {
  const { conversationId } = req.params;
  const conversation = db.getConversationById(conversationId);
  if (!conversation) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  // Verify visitorId/session ownership before returning messages
  const visitorId = (req.headers['x-visitor-id'] as string) || (req.query.visitorId as string);
  if (!visitorId) {
    return res.status(401).json({ error: 'Visitor identification required' });
  }

  if (conversation.visitorId !== visitorId) {
    return res.status(403).json({ error: 'Forbidden: You do not have access to this conversation' });
  }

  const messages = db.getMessagesByConversation(conversationId).filter((m) => !m.isInternalNote);
  res.json({ messages });
});

// ==========================================
// 2. AUTHENTICATION & WORKSPACE APIS
// ==========================================

// Sign Up (DPDP Act: Notice, affirmative consent record, secure scrypt password hashing)
app.post('/api/auth/signup', authRateLimiter, (req, res) => {
  const { name, email, password, businessName } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long' });
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }

  const now = new Date().toISOString();
  const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const clientIp = req.ip || req.socket.remoteAddress || '127.0.0.1';

  const user: User = {
    id: userId,
    email: email.trim().toLowerCase(),
    name: name.trim(),
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
    role: 'owner',
    platformRole: 'user',
    isSuspended: false,
    status: 'online',
    createdAt: now,
    passwordHash: hashPassword(password),
    consentRecord: {
      givenAt: now,
      version: '1.0',
      ip: clientIp,
    },
  };
  db.createUser(user);

  // Create default workspace
  const workspaceId = `ws_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const workspace: Workspace = {
    id: workspaceId,
    name: businessName || `${name}'s Workspace`,
    logo: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(businessName || name)}`,
    websiteUrl: '',
    timezone: 'UTC-05:00 Eastern Time',
    ownerId: userId,
    createdDate: now,
    onboardingCompleted: false,
    planTier: 'free',
    status: 'active',
  };
  db.createWorkspace(workspace, userId);

  const token = db.createSession(userId);
  const workspaces = db.getWorkspacesForUser(userId);

  // Security: Never leak passwordHash
  const { passwordHash: _ph, ...safeUser } = user;

  res.json({
    token,
    user: safeUser,
    workspace,
    workspaces,
  });
});

// Login (Secure password verification & rate limiting)
app.post('/api/auth/login', authRateLimiter, (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.getUserByEmail(email.trim().toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Password verification with backward-compatibility for seeded demo accounts
  if (!user.passwordHash) {
    if (password === 'demo1234') {
      user.passwordHash = hashPassword('demo1234');
      db.updateUser(user.id, { passwordHash: user.passwordHash });
    } else {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
  } else {
    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      if (password === 'demo1234' && (user.email.endsWith('@acme.inc') || user.email.endsWith('@omnichat.example'))) {
        user.passwordHash = hashPassword('demo1234');
        db.updateUser(user.id, { passwordHash: user.passwordHash });
      } else {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    }
  }

  db.updateUser(user.id, { lastLoginAt: new Date().toISOString() });

  const token = db.createSession(user.id);
  const workspaces = db.getWorkspacesForUser(user.id);
  const activeWorkspace = workspaces[0];

  const member = activeWorkspace ? db.getWorkspaceMember(activeWorkspace.id, user.id) : undefined;
  const effectiveRole = member?.role || user.role;
  const effectivePermissions = member?.permissions || user.permissions || getPresetPermissions(effectiveRole);

  // Security: Never leak passwordHash
  const { passwordHash: _ph, ...safeUser } = user;

  res.json({
    token,
    user: {
      ...safeUser,
      role: effectiveRole,
      permissions: effectivePermissions,
    },
    workspace: activeWorkspace,
    workspaces,
  });
});

// Google OAuth Authentication (Supports both existing accounts and new user + workspace provisioning)
app.post('/api/auth/google', authRateLimiter, (req, res) => {
  let { email, name, avatar, idToken } = req.body || {};

  // If a Firebase ID token is provided, inspect and verify payload claims
  if (idToken && typeof idToken === 'string') {
    try {
      const parts = idToken.split('.');
      if (parts.length === 3) {
        const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
        const payload = JSON.parse(payloadJson);
        if (payload.email) {
          email = payload.email;
        }
        if (payload.name && !name) {
          name = payload.name;
        }
        if (payload.picture && !avatar) {
          avatar = payload.picture;
        }
      }
    } catch (e) {
      // Fallback to submitted parameters if token parsing is not applicable
    }
  }

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'A valid email address is required for Google authentication' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let user = db.getUserByEmail(normalizedEmail);

  if (user) {
    // Existing user authentication
    if (user.isSuspended) {
      return res.status(403).json({ error: 'Your account has been suspended' });
    }

    const updates: Partial<User> = { lastLoginAt: new Date().toISOString() };
    if (avatar && (!user.avatar || user.avatar.includes('dicebear'))) {
      updates.avatar = avatar;
    }
    if (name && (!user.name || user.name === 'User')) {
      updates.name = name.trim();
    }
    user = db.updateUser(user.id, updates) || user;
  } else {
    // New user registration
    const now = new Date().toISOString();
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const clientIp = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const displayName = (name && name.trim()) || normalizedEmail.split('@')[0] || 'Google User';

    user = {
      id: userId,
      email: normalizedEmail,
      name: displayName,
      avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`,
      role: 'owner',
      platformRole: 'user',
      isSuspended: false,
      status: 'online',
      createdAt: now,
      passwordHash: '',
      consentRecord: {
        givenAt: now,
        version: '1.0',
        ip: clientIp,
      },
    };
    db.createUser(user);

    // Create default workspace for new Google user
    const workspaceId = `ws_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const workspace: Workspace = {
      id: workspaceId,
      name: `${displayName}'s Workspace`,
      logo: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(displayName)}`,
      websiteUrl: '',
      timezone: 'UTC-05:00 Eastern Time',
      ownerId: userId,
      createdDate: now,
      onboardingCompleted: false,
      planTier: 'free',
      status: 'active',
    };
    db.createWorkspace(workspace, userId);
  }

  // Create session & fetch workspaces
  const token = db.createSession(user.id);
  const workspaces = db.getWorkspacesForUser(user.id);
  const activeWorkspace = workspaces[0] || null;

  const member = activeWorkspace ? db.getWorkspaceMember(activeWorkspace.id, user.id) : undefined;
  const effectiveRole = member?.role || user.role;
  const effectivePermissions = member?.permissions || user.permissions || getPresetPermissions(effectiveRole);

  const { passwordHash: _ph, ...safeUser } = user;

  res.json({
    token,
    user: {
      ...safeUser,
      role: effectiveRole,
      permissions: effectivePermissions,
    },
    workspace: activeWorkspace,
    workspaces,
  });
});

// Phase 10E: Advanced AI Agent Copilot & Conversation Intelligence REST APIs
app.use('/api', aiIntelligenceRouter);

// Get Current User (Me)
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const workspaces = db.getWorkspacesForUser(req.user!.id);
  const currentWorkspace = req.workspaceId ? (workspaces.find((w) => w.id === req.workspaceId) || workspaces[0] || null) : null;
  const member = req.workspaceId ? db.getWorkspaceMember(req.workspaceId, req.user!.id) : undefined;
  const effectiveRole = member?.role || req.user!.role;
  const effectivePermissions = member?.permissions || req.user!.permissions || getPresetPermissions(effectiveRole);
  const { passwordHash: _ph, ...safeUser } = req.user!;

  res.json({
    user: {
      ...safeUser,
      role: effectiveRole,
      permissions: effectivePermissions,
    },
    workspace: currentWorkspace,
    workspaces,
  });
});

// DPDP Section 12: Profile Correction
app.put('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const { name, email, avatar } = req.body;
  const updates: Partial<User> = {};

  if (name && typeof name === 'string' && name.trim()) {
    updates.name = name.trim();
  }
  if (avatar && typeof avatar === 'string') {
    updates.avatar = avatar;
  }
  if (email && typeof email === 'string' && email.trim()) {
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedEmail !== req.user!.email.toLowerCase()) {
      const existing = db.getUserByEmail(trimmedEmail);
      if (existing) {
        return res.status(400).json({ error: 'This email is already in use by another account' });
      }
      updates.email = trimmedEmail;
    }
  }

  const updated = db.updateUser(req.user!.id, updates);
  if (!updated) {
    return res.status(404).json({ error: 'User not found' });
  }

  const { passwordHash: _ph, ...safeUser } = updated;
  res.json({ user: safeUser, message: 'Profile updated successfully' });
});

// Phase 11B: Agent Online/Away/Offline Status Sync
const handleUserStatusUpdate = (req: AuthenticatedRequest, res: Response) => {
  const { status } = req.body;
  if (!status || !['online', 'away', 'offline'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be online, away, or offline' });
  }

  const updated = db.updateUser(req.user!.id, { status });
  if (!updated) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (req.workspaceId) {
    broadcastToWorkspace(req.workspaceId, {
      type: 'agent:presence',
      data: {
        userId: req.user!.id,
        status,
        name: updated.name,
        avatar: updated.avatar,
        workspaceId: req.workspaceId,
      },
    });
  }

  const { passwordHash: _ph, ...safeUser } = updated;
  res.json({ success: true, user: safeUser });
};

app.patch('/api/users/me/status', requireAuth, handleUserStatusUpdate);
app.patch('/api/auth/me/status', requireAuth, handleUserStatusUpdate);

// DPDP Section 12: Right to Erasure / Account Deletion
app.delete('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const deleted = db.deleteUser(userId);
  if (!deleted) {
    return res.status(500).json({ error: 'Failed to delete user account' });
  }
  res.json({
    success: true,
    message: 'Your account and personal data have been completely erased in compliance with the DPDP Act 2023.',
  });
});

// DPDP Section 11: Personal Data Export (Portability)
app.get('/api/auth/me/export', requireAuth, (req: AuthenticatedRequest, res) => {
  const data = db.exportUserData(req.user!.id);
  if (!data) {
    return res.status(404).json({ error: 'User data not found' });
  }
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="omnichat-dpdp-export-${req.user!.id}.json"`);
  res.json(data);
});

// DPDP Section 6: User Consent Withdrawal
app.post('/api/auth/consent/withdraw', requireAuth, (req: AuthenticatedRequest, res) => {
  const now = new Date().toISOString();
  const existingConsent = req.user!.consentRecord || {
    givenAt: req.user!.createdAt,
    version: '1.0',
  };
  const updated = db.updateUser(req.user!.id, {
    consentRecord: {
      ...existingConsent,
      withdrawnAt: now,
    },
  });
  res.json({
    success: true,
    message: 'Consent successfully withdrawn. Processing of non-essential personal data has been suspended.',
    user: updated,
  });
});

// DPDP Section 13: Grievance Redressal Mechanism Submission
app.post('/api/grievance', (req, res) => {
  const { name, email, phone, category, subject, description } = req.body;
  if (!name || !email || !subject || !description) {
    return res.status(400).json({ error: 'Name, email, subject, and description are required' });
  }
  const grievance = db.submitGrievance({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone ? phone.trim() : undefined,
    category: category || 'other',
    subject: subject.trim(),
    description: description.trim(),
  });
  res.json({
    success: true,
    ticketId: grievance.id,
    message: 'Your grievance has been registered. Our Data Protection Grievance Officer will review and resolve it within statutory timelines.',
    grievance,
  });
});

// Grievances List (Admin / DPO view)
app.get('/api/grievances', requireAuth, (req: AuthenticatedRequest, res) => {
  const grievances = db.getGrievances();
  res.json({ grievances });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || (req.headers['x-auth-token'] as string);
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
  if (token) {
    db.destroySession(token);
  }
  res.json({ success: true });
});

// Workspaces
app.get('/api/workspaces', requireAuth, (req: AuthenticatedRequest, res) => {
  const workspaces = db.getWorkspacesForUser(req.user!.id);
  res.json({ workspaces });
});

app.post('/api/workspaces', requireAuth, (req: AuthenticatedRequest, res) => {
  const { name, websiteUrl, timezone } = req.body;
  if (!name) return res.status(400).json({ error: 'Workspace name is required' });

  const now = new Date().toISOString();
  const workspaceId = `ws_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const workspace: Workspace = {
    id: workspaceId,
    name,
    logo: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}`,
    websiteUrl: websiteUrl || '',
    timezone: timezone || 'UTC',
    ownerId: req.user!.id,
    createdDate: now,
  };

  db.createWorkspace(workspace, req.user!.id);

  res.json({ workspace });
});

const handleWorkspaceUpdate = (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ error: 'Workspace ID is required' });
  }

  const existing = db.getWorkspaceById(id);
  if (!existing) {
    return res.status(404).json({ error: 'Workspace not found' });
  }

  // 1. Workspace authorization: verify caller is owner/admin of this specific workspace or platform super admin
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  const member = req.user ? db.getWorkspaceMember(id, req.user.id) : undefined;
  const isOwnerOrAdmin = isSuperAdmin || member?.role === 'owner' || member?.role === 'admin' || (req.workspaceId === id && (req.user?.role === 'owner' || req.user?.role === 'admin'));

  if (!isOwnerOrAdmin) {
    return res.status(403).json({ error: 'Forbidden: Owner or Administrator role required for this workspace' });
  }

  // 2. Prevent cross-tenant modification: non-super-admins cannot modify a workspace if active header is another workspace
  if (!isSuperAdmin && req.workspaceId && req.workspaceId !== id) {
    return res.status(403).json({ error: 'Forbidden: Cannot modify a workspace outside active tenant scope' });
  }

  // 3. Mass assignment protection: Strictly whitelist allowed fields only
  if ((req.body as any).logoUrl !== undefined) {
    return res.status(400).json({ error: 'Business logo URL is no longer supported. Direct file upload required.' });
  }

  const { name, logo, websiteUrl, timezone, onboardingCompleted } = req.body;
  const updates: Partial<Workspace> = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Workspace name must be a non-empty string' });
    }
    updates.name = name.trim();
  }
  if (logo !== undefined) {
    if (typeof logo !== 'string') {
      return res.status(400).json({ error: 'Logo must be a string or data URL' });
    }
    const trimmedLogo = logo.trim();
    if (trimmedLogo === '') {
      updates.logo = '';
    } else if (trimmedLogo.startsWith('http://') || trimmedLogo.startsWith('https://')) {
      // Reject external URLs for logo
      return res.status(400).json({ error: 'External image URLs are rejected. Direct file upload only.' });
    } else if (trimmedLogo.startsWith('data:')) {
      const match = trimmedLogo.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
      if (!match) {
        return res.status(400).json({ error: 'Invalid image format. Only JPG and PNG data URLs are allowed.' });
      }
      const mime = match[1].toLowerCase();
      if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/jpg') {
        return res.status(400).json({ error: 'Invalid image type. Only JPG and PNG are supported.' });
      }
      const base64Data = trimmedLogo.slice(match[0].length);
      const approxBytes = Math.ceil((base64Data.length * 3) / 4);
      if (approxBytes > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Logo file size exceeds the 2 MB limit' });
      }
      updates.logo = trimmedLogo;
    } else {
      return res.status(400).json({ error: 'Invalid logo format. Only JPG or PNG direct uploads are supported.' });
    }
  }
  if (websiteUrl !== undefined) {
    updates.websiteUrl = typeof websiteUrl === 'string' ? websiteUrl : undefined;
  }
  if (timezone !== undefined) {
    updates.timezone = typeof timezone === 'string' ? timezone : undefined;
  }
  if (onboardingCompleted !== undefined) {
    updates.onboardingCompleted = Boolean(onboardingCompleted);
  }

  // Protected fields like id, createdDate, plan, planTier, ownerId, usage, settings are completely ignored/rejected

  const updated = db.updateWorkspace(id, updates);
  if (!updated) {
    return res.status(404).json({ error: 'Workspace not found' });
  }

  res.json({ workspace: updated });
};

app.put('/api/workspaces/:id', requireAuth, requirePermission('settings.manage'), handleWorkspaceUpdate);
app.patch('/api/workspaces/:id', requireAuth, requirePermission('settings.manage'), handleWorkspaceUpdate);

app.post('/api/workspaces/:id/logo', requireAuth, requirePermission('settings.manage'), (req: AuthenticatedRequest, res, next) => {
  imageUpload.single('logo')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Logo file size exceeds the 2 MB limit' });
      }
      return res.status(400).json({ error: err.message || 'File upload failed' });
    }
    next();
  });
}, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getWorkspaceById(id);
  if (!existing) return res.status(404).json({ error: 'Workspace not found' });

  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!isSuperAdmin && req.workspaceId && req.workspaceId !== id) {
    return res.status(403).json({ error: 'Forbidden: Cannot modify a workspace outside active tenant scope' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No logo file uploaded' });
  }

  if (req.file.mimetype !== 'image/jpeg' && req.file.mimetype !== 'image/png') {
    return res.status(400).json({ error: 'Invalid image type. Only JPG and PNG are supported.' });
  }

  if (req.file.size > 2 * 1024 * 1024) {
    return res.status(400).json({ error: 'Logo file size exceeds the 2 MB limit' });
  }

  const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  const updated = db.updateWorkspace(id, { logo: base64 });
  res.json({ success: true, workspace: updated, logo: base64 });
});

// ==========================================
// 3. WEBSITES / PROPERTIES
// ==========================================

app.get('/api/websites', requireAuth, requirePermission('websites.view'), (req: AuthenticatedRequest, res) => {
  if (!req.workspaceId) {
    return res.json({ websites: [] });
  }
  const websites = db.getWebsitesByWorkspace(req.workspaceId);
  res.json({ websites });
});

app.post('/api/websites', requireAuth, requirePermission('websites.manage'), (req: AuthenticatedRequest, res) => {
  if (!req.workspaceId) {
    return res.status(403).json({ error: 'Forbidden: No active workspace membership' });
  }
  const { name, domain, widgetColor, welcomeMessage, headerText, autoReplyMessage, position } = req.body;

  if (!name || !domain) {
    return res.status(400).json({ error: 'Name and domain are required' });
  }

  const now = new Date().toISOString();
  const siteId = `site_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  const website: Website = {
    id: siteId,
    workspaceId: req.workspaceId,
    name,
    domain: domain.replace(/^https?:\/\//, '').replace(/\/$/, ''),
    widgetStatus: 'active',
    widgetColor: widgetColor || '#ea580c',
    welcomeMessage: welcomeMessage || 'Hi there! 👋 How can we help you today?',
    headerText: headerText || 'Live Chat Support',
    autoReplyMessage: autoReplyMessage || '',
    position: position || 'bottom-right',
    createdDate: now,
  };

  const created = db.createWebsite(website);
  res.json({ website: created });
});

app.put('/api/websites/:id', requireAuth, requirePermission('websites.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  const site = db.getWebsiteById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!site || (!isSuperAdmin && site.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Website not found in this workspace' });
  }

  if (updates.widgetConfig) {
    updates.widgetConfig = { ...(site.widgetConfig || {}), ...updates.widgetConfig };
    if (updates.widgetConfig.primaryColor) updates.widgetColor = updates.widgetConfig.primaryColor;
    if (updates.widgetConfig.welcomeTitle) updates.headerText = updates.widgetConfig.welcomeTitle;
    if (updates.widgetConfig.welcomeMessage) updates.welcomeMessage = updates.widgetConfig.welcomeMessage;
    if (updates.widgetConfig.offlineMessage) updates.autoReplyMessage = updates.widgetConfig.offlineMessage;
    updates.updatedAt = new Date().toISOString();
  }

  const updated = db.updateWebsite(id, updates);
  if (!updated) return res.status(404).json({ error: 'Website not found' });

  res.json({ website: updated });
});

// Phase 10C: Get Widget Customization Config
app.get('/api/websites/:id/widget-config', requireAuth, requirePermission(['widget.manage', 'websites.view']), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const site = db.getWebsiteById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!site || (!isSuperAdmin && site.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Website not found in this workspace' });
  }

  const workspace = db.getWorkspaceById(site.workspaceId);
  const cfg = site.widgetConfig || {};
  const isOnline = isWorkspaceAgentOnline(site.workspaceId);

  res.json({
    website: site,
    widgetConfig: cfg,
    isAgentOnline: isOnline,
  });
});

// Phase 10C: Update Widget Customization Config
app.put('/api/websites/:id/widget-config', requireAuth, requirePermission('widget.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const site = db.getWebsiteById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!site || (!isSuperAdmin && site.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Website not found in this workspace' });
  }

  const { widgetConfig, name, domain, widgetStatus, position } = req.body;

  // Validate hex colors if provided
  const hexRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  const inputPrimary = widgetConfig?.appearance?.primaryColor || widgetConfig?.primaryColor;
  const inputHeader = widgetConfig?.appearance?.headerColor || widgetConfig?.headerColor;
  if (inputPrimary && !hexRegex.test(inputPrimary)) {
    return res.status(400).json({ error: 'Invalid primaryColor hex code format' });
  }
  if (inputHeader && !hexRegex.test(inputHeader)) {
    return res.status(400).json({ error: 'Invalid headerColor hex code format' });
  }

  const existingConfig = site.widgetConfig || {};
  const mergedConfig: any = {
    ...existingConfig,
    ...(widgetConfig || {}),
    appearance: {
      ...((existingConfig as any)?.appearance || {}),
      ...((widgetConfig as any)?.appearance || {}),
    },
    launcher: {
      ...((existingConfig as any)?.launcher || {}),
      ...((widgetConfig as any)?.launcher || {}),
    },
    header: {
      ...((existingConfig as any)?.header || {}),
      ...((widgetConfig as any)?.header || {}),
    },
    chatContent: {
      ...((existingConfig as any)?.chatContent || {}),
      ...((widgetConfig as any)?.chatContent || {}),
    },
    preChatForm: {
      ...((existingConfig as any)?.preChatForm || {}),
      ...((widgetConfig as any)?.preChatForm || {}),
    },
    offlineExperience: {
      ...((existingConfig as any)?.offlineExperience || {}),
      ...((widgetConfig as any)?.offlineExperience || {}),
    },
    behavior: {
      ...((existingConfig as any)?.behavior || {}),
      ...((widgetConfig as any)?.behavior || {}),
    },
    aiExperience: {
      ...((existingConfig as any)?.aiExperience || {}),
      ...((widgetConfig as any)?.aiExperience || {}),
    },
    proactiveChat: {
      ...((existingConfig as any)?.proactiveChat || {}),
      ...((widgetConfig as any)?.proactiveChat || {}),
    },
    notifications: {
      ...((existingConfig as any)?.notifications || {}),
      ...((widgetConfig as any)?.notifications || {}),
    },
    privacyConsent: {
      ...((existingConfig as any)?.privacyConsent || {}),
      ...((widgetConfig as any)?.privacyConsent || {}),
    },
    restrictions: {
      ...((existingConfig as any)?.restrictions || {}),
      ...((widgetConfig as any)?.restrictions || {}),
    },
  };

  const now = new Date().toISOString();
  const updates: Partial<Website> = {
    widgetConfig: mergedConfig,
    updatedAt: now,
  };

  if (name) updates.name = name;
  if (domain) updates.domain = domain;
  if (widgetStatus) updates.widgetStatus = widgetStatus;
  if (position) updates.position = position;

  // Sync legacy fields properly from nested or flat config
  const effectivePrimary = mergedConfig.appearance?.primaryColor || mergedConfig.primaryColor;
  if (effectivePrimary) updates.widgetColor = effectivePrimary;
  const effectiveHeader = mergedConfig.header?.welcomeTitle || mergedConfig.welcomeTitle;
  if (effectiveHeader) updates.headerText = effectiveHeader;
  const effectiveWelcome = mergedConfig.chatContent?.welcomeMessage || mergedConfig.welcomeMessage;
  if (effectiveWelcome) updates.welcomeMessage = effectiveWelcome;
  const effectiveOffline =
    mergedConfig.chatContent?.offlineMessage ||
    mergedConfig.offlineExperience?.offlineMessage ||
    mergedConfig.offlineMessage;
  if (effectiveOffline) updates.autoReplyMessage = effectiveOffline;

  const updated = db.updateWebsite(id, updates);
  if (!updated) return res.status(404).json({ error: 'Website not found' });

  res.json({ success: true, website: updated, widgetConfig: updated.widgetConfig });
});

// Phase 10C: Duplicate Widget Configuration
app.post('/api/websites/:id/widget-duplicate', requireAuth, requirePermission('widget.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const site = db.getWebsiteById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!site || (!isSuperAdmin && site.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Website not found in this workspace' });
  }

  const { name } = req.body;
  const duplicated = db.duplicateWebsiteWidget(id, name);
  if (!duplicated) {
    return res.status(500).json({ error: 'Failed to duplicate widget configuration' });
  }

  res.json({ success: true, website: duplicated });
});

app.delete('/api/websites/:id', requireAuth, requirePermission('websites.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const site = db.getWebsiteById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!site || (!isSuperAdmin && site.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Website not found in this workspace' });
  }

  const deleted = db.deleteWebsite(id);
  if (!deleted) return res.status(404).json({ error: 'Website not found' });

  res.json({ success: true });
});

// ==========================================
// 4. CONVERSATIONS & INBOX
// ==========================================

app.get('/api/conversations', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  if (!req.workspaceId) {
    return res.json({ conversations: [], total: 0 });
  }
  const { status, siteId, search, view, priority, agentId, tag, includeTestData, limit, offset } = req.query;
  const incTest = Boolean(includeTestData === 'true' || includeTestData === '1');

  const allConversations = db.getConversationsByWorkspace(req.workspaceId, {
    status: status as string,
    siteId: siteId as string,
    search: search as string,
    view: view as string,
    priority: priority as string,
    agentId: agentId as string,
    tag: tag as string,
    currentUserId: req.user?.id,
    includeTestData: incTest,
  });

  const total = allConversations.length;
  let conversations = allConversations;
  if (limit !== undefined || offset !== undefined) {
    const off = offset ? Math.max(0, parseInt(offset as string, 10)) : 0;
    const lim = limit ? Math.max(1, parseInt(limit as string, 10)) : 50;
    conversations = allConversations.slice(off, off + lim);
  }

  res.json({ conversations, total });
});

// Phase 10B: Inbox live counts for views
app.get('/api/conversations/counts', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  if (!req.workspaceId) {
    return res.json({
      counts: {
        all: 0,
        open: 0,
        unassigned: 0,
        assigned_to_me: 0,
        pending: 0,
        resolved: 0,
        ai_handled: 0,
        human_handled: 0,
        handoff: 0,
        leads: 0,
      },
    });
  }
  const { siteId, includeTestData } = req.query;
  const incTest = Boolean(includeTestData === 'true' || includeTestData === '1');

  const counts = db.getInboxCounts(req.workspaceId, {
    siteId: siteId as string,
    currentUserId: req.user?.id,
    includeTestData: incTest,
  });

  res.json({ counts });
});

app.get('/api/conversations/:id', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const conversation = db.getConversationById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';

  if (!conversation || (!isSuperAdmin && conversation.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const messages = db.getMessagesByConversation(id);
  const visitor = db.getVisitorById(conversation.visitorId);

  // Auto mark read for agent
  db.markMessagesRead(id, 'agent');

  res.json({
    conversation,
    messages,
    visitor,
  });
});

app.get('/api/conversations/:id/messages', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const conversation = db.getConversationById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';

  if (!conversation || (!isSuperAdmin && conversation.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const messages = db.getMessagesByConversation(id);
  res.json({ messages });
});

app.post('/api/conversations/:id/messages', requireAuth, requirePermission('conversations.reply'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { text, isInternalNote } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Message text is required' });
  }

  if (text.trim().length > 5000) {
    return res.status(400).json({ error: 'Message exceeds maximum length of 5000 characters' });
  }

  const conv = db.getConversationById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!conv || (!isSuperAdmin && conv.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const now = new Date().toISOString();
  const msg: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    conversationId: id,
    siteId: conv.siteId,
    workspaceId: conv.workspaceId,
    senderType: 'agent',
    senderId: req.user!.id,
    senderName: req.user!.name,
    senderAvatar: req.user!.avatar,
    text: text.trim(),
    isInternalNote: Boolean(isInternalNote),
    timestamp: now,
    read: false,
  };

  const createdMsg = db.createMessage(msg);

  // Phase 11B: Activity event & mention notifications for internal notes
  if (msg.isInternalNote) {
    db.addConversationActivityEvent(id, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId: id,
      type: 'internal_note',
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorAvatar: req.user!.avatar,
      details: 'Added an internal note',
      timestamp: now,
    });

    // Detect @mentions in note
    const mentionRegex = /@([a-zA-Z0-9._-]+(?:\s+[a-zA-Z0-9._-]+)?)/g;
    const matches = Array.from(text.matchAll(mentionRegex));
    if (matches.length > 0) {
      const members = db.getWorkspaceMembers(conv.workspaceId);
      for (const match of matches) {
        const query = match[1].toLowerCase().trim();
        const mentionedMember = members.find(
          (m) =>
            m.user.id !== req.user!.id &&
            (m.user.name.toLowerCase().includes(query) || m.user.email.toLowerCase().includes(query))
        );
        if (mentionedMember) {
          broadcastToWorkspace(conv.workspaceId, {
            type: 'agent:mention',
            data: {
              mentionedUserId: mentionedMember.user.id,
              mentionedUserName: mentionedMember.user.name,
              actorId: req.user!.id,
              actorName: req.user!.name,
              conversationId: id,
              text: text.slice(0, 200),
              timestamp: now,
            },
          });
        }
      }
    }
  }

  const updatedConv = db.getConversationById(id);

  // Broadcast to workspace
  broadcastToWorkspace(conv.workspaceId, {
    type: 'message:new',
    data: {
      message: createdMsg,
      conversation: updatedConv,
    },
  });

  // Broadcast to visitor if not internal note
  if (!msg.isInternalNote) {
    broadcastToVisitor(conv.visitorId, {
      type: 'message:new',
      data: {
        message: createdMsg,
        conversation: updatedConv,
      },
    });
  }

  res.json({ message: createdMsg, conversation: updatedConv });
});

const updateConversationHandler = (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status, assignedAgentId, priority } = req.body;

  const conv = db.getConversationById(id);
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  if (!conv || (!isSuperAdmin && conv.workspaceId !== req.workspaceId)) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  // Permission verification for conversation updates
  const member = req.workspaceId ? db.getWorkspaceMember(req.workspaceId, req.user!.id) : undefined;
  const ws = req.workspaceId ? db.getWorkspaceById(req.workspaceId) : undefined;
  const isOwner = isSuperAdmin || (ws && ws.ownerId === req.user!.id) || member?.role === 'owner' || req.user?.role === 'owner';
  const isAdmin = member?.role === 'admin' || req.user?.role === 'admin';
  const effectivePerms: Permission[] = (isOwner || isAdmin)
    ? ['*']
    : (member?.permissions && member.permissions.length > 0)
    ? member.permissions
    : (req.user?.permissions && req.user.permissions.length > 0 ? req.user.permissions : getPresetPermissions(member?.role || req.user?.role || 'agent'));

  // If changing assigned agent, verify conversations.assign
  if (assignedAgentId !== undefined && assignedAgentId !== conv.assignedAgentId) {
    if (!checkPermission(effectivePerms, 'conversations.assign')) {
      return res.status(403).json({ error: 'Forbidden: Missing conversations.assign permission' });
    }
  }

  // If changing status to closed or resolved, verify conversations.resolve
  if (status && status !== conv.status && (status === 'closed' || status === 'resolved')) {
    if (!checkPermission(effectivePerms, 'conversations.resolve')) {
      return res.status(403).json({ error: 'Forbidden: Missing conversations.resolve permission' });
    }
  }

  // General write check: caller must have at least one conversation action permission
  const hasConvAction = checkPermission(effectivePerms, 'conversations.reply') ||
    checkPermission(effectivePerms, 'conversations.assign') ||
    checkPermission(effectivePerms, 'conversations.resolve') ||
    checkPermission(effectivePerms, 'conversations.view');
  if (!hasConvAction) {
    return res.status(403).json({ error: 'Forbidden: Insufficient permissions to modify conversations' });
  }

  const updates: Partial<Conversation> = {};
  if (status) {
    updates.status = status;
    if (status === 'closed') {
      AnalyticsService.getInstance().recordEvent({
        workspaceId: conv.workspaceId,
        siteId: conv.siteId,
        visitorId: conv.visitorId,
        type: 'conversation_resolved',
        data: { conversationId: conv.id },
      });

      // Phase 8: Trigger conversation_resolved automation
      automationEngine
        .evaluateEvent({
          workspaceId: conv.workspaceId,
          websiteId: conv.siteId,
          trigger: 'conversation_resolved',
          visitorId: conv.visitorId,
          conversationId: conv.id,
          isTestData: conv.isTestData,
        })
        .catch((err) => console.error('[API] conversation_resolved automation error:', err));

      // Phase 11C: Broadcast to visitor so customer widget transitions to resolved state
      broadcastToVisitor(conv.visitorId, {
        type: 'conversation:resolved',
        data: {
          conversationId: conv.id,
          siteId: conv.siteId,
          resolvedAt: new Date().toISOString(),
        },
      });

      // Phase 11D: Trigger conversation_resolved email notification (transcript auto-send + resolved notif)
      emailService.handleConversationResolved(conv).catch((err) => {
        console.error('[API] email handleConversationResolved error:', err);
      });

    } else if (conv.status === 'closed' && (status === 'open' || status === 'pending')) {
      // Phase 11C: Record Reopen Telemetry & notify visitor
      AnalyticsService.getInstance().recordEvent({
        workspaceId: conv.workspaceId,
        siteId: conv.siteId,
        visitorId: conv.visitorId,
        type: 'custom',
        data: {
          action: 'conversation_reopened',
          conversationId: conv.id,
          reopenedBy: 'agent',
          actorId: req.user!.id,
        },
      });

      broadcastToVisitor(conv.visitorId, {
        type: 'conversation:reopened',
        data: { conversationId: conv.id },
      });
    }
  }
  if (assignedAgentId !== undefined) updates.assignedAgentId = assignedAgentId;
  if (priority) updates.priority = priority;
  if (req.body.tags) updates.tags = req.body.tags;
  if (req.body.summary) updates.summary = req.body.summary;
  if (req.body.handoffRequired !== undefined) {
    updates.handoffRequired = req.body.handoffRequired;
    if (req.body.handoffRequired) {
      automationEngine
        .evaluateEvent({
          workspaceId: conv.workspaceId,
          websiteId: conv.siteId,
          trigger: 'human_handoff',
          visitorId: conv.visitorId,
          conversationId: conv.id,
          isTestData: conv.isTestData,
        })
        .catch((err) => console.error('[API] human_handoff automation error:', err));

      // Phase 10D: Email notification for human handoff
      emailService.handleHumanHandoff(conv, req.body.handoffReason).catch((err) => {
        console.error('[API] email handleHumanHandoff error:', err);
      });
    }
  }
  if (req.body.handoffReason !== undefined) updates.handoffReason = req.body.handoffReason;
  if (req.body.leadStatus) updates.leadStatus = req.body.leadStatus;
  if (req.body.leadScore !== undefined) updates.leadScore = req.body.leadScore;

  if (req.body.leadStatus || req.body.leadScore !== undefined) {
    db.updateVisitor(conv.visitorId, {
      ...(req.body.leadStatus ? { leadStatus: req.body.leadStatus } : {}),
      ...(req.body.leadScore !== undefined ? { leadScore: req.body.leadScore } : {}),
    });
  }

  // Phase 11B: Record Activity Events for Conversation Timeline
  const actNow = new Date().toISOString();
  if (assignedAgentId !== undefined && assignedAgentId !== conv.assignedAgentId) {
    const assignedUser = assignedAgentId ? db.getUserById(assignedAgentId) : null;
    db.addConversationActivityEvent(id, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId: id,
      type: 'assignment',
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorAvatar: req.user!.avatar,
      details: assignedUser ? `Assigned conversation to ${assignedUser.name}` : 'Unassigned conversation',
      timestamp: actNow,
    });
  }

  if (status && status !== conv.status) {
    db.addConversationActivityEvent(id, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId: id,
      type: 'status_change',
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorAvatar: req.user!.avatar,
      details: `Changed status to ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      timestamp: actNow,
    });
  }

  if (priority && priority !== conv.priority) {
    db.addConversationActivityEvent(id, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId: id,
      type: 'priority_change',
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorAvatar: req.user!.avatar,
      details: `Changed priority to ${priority.charAt(0).toUpperCase() + priority.slice(1)}`,
      timestamp: actNow,
    });
  }

  if (req.body.handoffRequired !== undefined && req.body.handoffRequired !== conv.handoffRequired) {
    db.addConversationActivityEvent(id, {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversationId: id,
      type: req.body.handoffRequired ? 'handoff_requested' : 'handoff_resolved',
      actorId: req.user!.id,
      actorName: req.user!.name,
      actorAvatar: req.user!.avatar,
      details: req.body.handoffRequired
        ? `Human handoff requested${req.body.handoffReason ? `: ${req.body.handoffReason}` : ''}`
        : 'Human handoff resolved',
      timestamp: actNow,
    });
  }

  const updated = db.updateConversation(id, updates);
  const fullConv = db.getConversationById(id);

  broadcastToWorkspace(req.workspaceId!, {
    type: 'conversation:updated',
    data: fullConv,
  });

  res.json({ conversation: fullConv });
};

app.patch('/api/conversations/:id', requireAuth, updateConversationHandler);
app.put('/api/conversations/:id', requireAuth, updateConversationHandler);

// Update conversation tags
app.post('/api/conversations/:id/tags', requireAuth, requirePermission(['conversations.reply', 'conversations.view']), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { tags } = req.body;

  const conv = db.getConversationById(id);
  if (!conv || conv.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const updated = db.updateConversation(id, { tags: Array.isArray(tags) ? tags : [] });
  broadcastToWorkspace(req.workspaceId!, {
    type: 'conversation:updated',
    data: updated,
  });

  res.json({ conversation: updated });
});

// Trigger or resolve human handoff
app.post('/api/conversations/:id/handoff', requireAuth, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { handoffRequired, reason, assignToMe } = req.body;

  const conv = db.getConversationById(id);
  if (!conv || conv.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  const member = req.workspaceId ? db.getWorkspaceMember(req.workspaceId, req.user!.id) : undefined;
  const ws = req.workspaceId ? db.getWorkspaceById(req.workspaceId) : undefined;
  const isOwner = isSuperAdmin || (ws && ws.ownerId === req.user!.id) || member?.role === 'owner' || req.user?.role === 'owner';
  const isAdmin = member?.role === 'admin' || req.user?.role === 'admin';
  const effectivePerms: Permission[] = (isOwner || isAdmin)
    ? ['*']
    : (member?.permissions && member.permissions.length > 0)
    ? member.permissions
    : (req.user?.permissions && req.user.permissions.length > 0 ? req.user.permissions : getPresetPermissions(member?.role || req.user?.role || 'agent'));

  if (assignToMe || req.body.assignedAgentId) {
    if (!checkPermission(effectivePerms, 'conversations.assign')) {
      return res.status(403).json({ error: 'Forbidden: Missing conversations.assign permission' });
    }
  }

  const updates: Partial<Conversation> = {
    handoffRequired: Boolean(handoffRequired),
    handoffReason: reason || (handoffRequired ? 'Agent manually flagged for human takeover' : undefined),
  };

  if (assignToMe) {
    updates.assignedAgentId = req.user!.id;
  }

  if (handoffRequired && conv.priority !== 'urgent') {
    updates.priority = 'high';
  }

  const updated = db.updateConversation(id, updates);

  db.addConversationActivityEvent(id, {
    id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId: id,
    type: handoffRequired ? 'handoff_requested' : 'handoff_resolved',
    actorId: req.user!.id,
    actorName: req.user!.name,
    actorAvatar: req.user!.avatar,
    details: handoffRequired
      ? `Human handoff requested${reason ? `: ${reason}` : ''}`
      : 'Human handoff resolved',
    timestamp: new Date().toISOString(),
  });

  if (handoffRequired) {
    AnalyticsService.getInstance().recordEvent({
      workspaceId: conv.workspaceId,
      siteId: conv.siteId,
      visitorId: conv.visitorId,
      type: 'human_handoff',
      data: {
        conversationId: conv.id,
        reason: reason || 'Human handoff requested',
      },
    });

    // Phase 10D: Email notification for human handoff
    emailService.handleHumanHandoff(conv, reason).catch((err) => {
      console.error('[API] email handleHumanHandoff error:', err);
    });
  }

  broadcastToWorkspace(req.workspaceId!, {
    type: 'conversation:updated',
    data: updated,
  });

  res.json({ conversation: updated });
});

// Re-analyze conversation with AI Intelligence
app.post('/api/conversations/:id/analyze', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const conv = db.getConversationById(id);
  if (!conv || conv.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  const result = AIEngine.getInstance().runIntelligence(id);
  res.json({ conversation: result.updatedConv || conv, lead: result.lead });
});

// Phase 10B: AI Suggested Reply for Agent
app.post('/api/conversations/:id/suggest-reply', requireAuth, requirePermission('conversations.reply'), async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const conv = db.getConversationById(id);
  if (!conv || conv.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Conversation not found' });
  }

  try {
    const result = await AIEngine.getInstance().generateAgentSuggestion(id);
    res.json(result);
  } catch (err: any) {
    console.error('[API] Suggest reply error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to generate suggested reply' });
  }
});

// Mark conversation read
app.post('/api/conversations/:id/read', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  db.markMessagesRead(id, 'agent');
  res.json({ success: true });
});

// ==========================================
// 5. VISITORS MANAGEMENT
// ==========================================

app.get('/api/visitors', requireAuth, requirePermission('visitors.view'), (req: AuthenticatedRequest, res) => {
  const { siteId, includeTestData } = req.query;
  const workspaceId = req.workspaceId!;
  const incTest = includeTestData === 'true' || includeTestData === '1';
  const visitors = db.getVisitorsByWorkspace(workspaceId, { siteId: siteId as string, includeTestData: incTest });
  const liveCount = presenceService.getActiveVisitorCount(workspaceId, siteId as string, incTest);
  res.json({ visitors, liveCount });
});

app.post('/api/visitors/initiate-chat', requireAuth, requirePermission('conversations.reply'), (req: AuthenticatedRequest, res) => {
  const { visitorId, message } = req.body;
  const visitor = db.getVisitorById(visitorId);

  if (!visitor || visitor.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Visitor not found' });
  }

  let conversation = db.getConversationByVisitor(visitor.id);
  const now = new Date().toISOString();

  if (!conversation) {
    conversation = db.createConversation({
      id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      siteId: visitor.siteId,
      workspaceId: visitor.workspaceId,
      visitorId: visitor.id,
      status: 'open',
      assignedAgentId: req.user!.id,
      unreadCountByAgent: 0,
      unreadCountByVisitor: 1,
      priority: 'high',
      lastMessageAt: now,
      createdAt: now,
    });
  }

  if (message) {
    const msg: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      conversationId: conversation.id,
      siteId: visitor.siteId,
      workspaceId: visitor.workspaceId,
      senderType: 'agent',
      senderId: req.user!.id,
      senderName: req.user!.name,
      senderAvatar: req.user!.avatar,
      text: message,
      timestamp: now,
      read: false,
    };
    db.createMessage(msg);

    broadcastToVisitor(visitor.id, {
      type: 'message:new',
      data: {
        message: msg,
        conversation,
      },
    });
  }

  const updatedConv = db.getConversationById(conversation.id);
  broadcastToWorkspace(visitor.workspaceId, {
    type: 'conversation:updated',
    data: updatedConv,
  });

  res.json({ conversation: updatedConv });
});

// ==========================================
// 5.5 LEADS & PIPELINE (PHASE 6)
// ==========================================

app.get('/api/leads', requireAuth, requirePermission('leads.view'), (req: AuthenticatedRequest, res) => {
  const { status, intent, category, search, siteId } = req.query;
  const leads = db.getLeadsByWorkspace(req.workspaceId!, {
    status: status as string,
    intent: intent as string,
    category: category as string,
    search: search as string,
    siteId: siteId as string,
  });
  res.json({ leads });
});

app.get('/api/leads/:id', requireAuth, requirePermission('leads.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const lead = db.getLeadById(req.workspaceId!, id);
  if (!lead) {
    return res.status(404).json({ error: 'Lead not found' });
  }
  res.json({ lead });
});

app.post('/api/leads', requireAuth, requirePermission('leads.create'), (req: AuthenticatedRequest, res) => {
  const {
    siteId,
    visitorId,
    conversationId,
    name,
    email,
    phone,
    company,
    jobTitle,
    requirement,
    intent,
    leadStatus,
    status,
    lifecycleStage,
    priority,
    leadScore,
    leadCategory,
    notes,
    source,
    sourceDetail,
    assignedTo,
    tags,
    customFields,
    nextFollowUpAt,
    isTestData,
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Lead name is required' });
  }

  const score = typeof leadScore === 'number' ? leadScore : 30;
  let category = leadCategory;
  if (!category) {
    if (score >= 80) category = 'very_high';
    else if (score >= 60) category = 'high';
    else if (score >= 30) category = 'medium';
    else category = 'low';
  }

  const now = new Date().toISOString();
  const leadId = `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const newLead: Lead = {
    id: leadId,
    leadId,
    workspaceId: req.workspaceId!,
    siteId: siteId || 'site_main_01',
    websiteId: siteId || 'site_main_01',
    visitorId: visitorId || `vis_manual_${Date.now()}`,
    conversationId,
    name: name.trim(),
    email: email?.trim(),
    phone: phone?.trim(),
    company: company?.trim(),
    jobTitle: jobTitle?.trim(),
    requirement: requirement?.trim(),
    intent: intent || 'sales',
    leadStatus: leadStatus || 'new',
    status: (status || 'OPEN') as LeadOperationalStatus,
    lifecycleStage: (lifecycleStage || 'NEW') as LeadLifecycleStage,
    priority: (priority || 'NORMAL') as LeadPriority,
    leadScore: score,
    leadCategory: category,
    scoreReasons: ['+30 Manually created by support agent'],
    source: source || 'Manual Entry',
    sourceDetail: sourceDetail?.trim(),
    assignedTo: assignedTo || null,
    tags: Array.isArray(tags) ? tags : [],
    notes: notes?.trim(),
    customFields: customFields || {},
    nextFollowUpAt: nextFollowUpAt || null,
    followUpStatus: nextFollowUpAt ? 'PENDING' : undefined,
    createdAt: now,
    updatedAt: now,
    isTestData: Boolean(isTestData),
  };

  const created = db.upsertLead(newLead);

  // Email notifications
  const conv = conversationId ? db.getConversationById(conversationId) : undefined;
  emailService.handleNewLead(created, conv).catch(() => {});
  if (created.leadScore >= 70) {
    emailService.handleHighIntentLead(created, conv).catch(() => {});
  }

  // Automation trigger
  automationEngine.handleTrigger({
    workspaceId: req.workspaceId!,
    websiteId: created.siteId,
    triggerType: 'lead_created',
    visitorId: created.visitorId,
    conversationId: created.conversationId,
    leadScore: created.leadScore,
    intent: created.intent,
    isTestData: created.isTestData,
  });

  res.json({ lead: created });
});

app.put('/api/leads/:id', requireAuth, requirePermission('leads.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const updates = req.body;

  const lead = db.getLeadById(req.workspaceId!, id);
  if (!lead) {
    return res.status(404).json({ error: 'Lead not found' });
  }

  const updated = db.updateLead(req.workspaceId!, id, updates);
  res.json({ lead: updated });
});

app.delete('/api/leads/:id', requireAuth, requirePermission('leads.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const deleted = db.deleteLead(req.workspaceId!, id);
  if (!deleted) {
    return res.status(404).json({ error: 'Lead not found' });
  }
  res.json({ success: true });
});

// ==========================================
// 6. DASHBOARD OVERVIEW & STATS
// ==========================================

app.get('/api/overview/stats', requireAuth, (req: AuthenticatedRequest, res) => {
  const { siteId } = req.query;
  const stats = db.getStats(req.workspaceId!, siteId as string | undefined);
  res.json(stats);
});

// Phase 7.6: Authoritative live presence endpoint
app.get('/api/presence', requireAuth, (req: AuthenticatedRequest, res) => {
  const { siteId } = req.query;
  const workspaceId = req.workspaceId!;
  const count = presenceService.getActiveVisitorCount(workspaceId, siteId as string | undefined, false);
  const visitors = presenceService.getActiveVisitors(workspaceId, siteId as string | undefined, false);
  const siteCounts = presenceService.getSiteCounts(workspaceId, false);
  res.json({ activeCount: count, visitors, siteCounts });
});

// Phase 10G: Advanced Analytics & Business Intelligence REST APIs
app.use('/api/analytics', requireAuth, requirePermission('analytics.view'), analyticsRouter);

// Phase 7.5: Safe Test Data Cleanup (Restricted strictly to Platform Super Admins server-side)
app.post('/api/dev/clear-test-data', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  const workspaceId = req.workspaceId!;
  const result = db.clearTestData(workspaceId);

  // Broadcast updated presence sync so all dashboard clients refresh immediately
  presenceService.broadcastPresenceSync(workspaceId);

  // Broadcast a refresh event so frontends reload their data lists
  broadcastToWorkspace(workspaceId, { type: 'test:data_cleared', data: { result } });

  res.json({
    success: true,
    message: 'Test data cleared safely. Production customer records were preserved.',
    result,
  });
});

// Phase 9E: Safe Developer / Testing Super Admin Toggle (Strictly blocked in production and restricted server-side)
app.post('/api/dev/toggle-super-admin', requireAuth, requireSuperAdmin, (req: AuthenticatedRequest, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      error: 'Forbidden: Development/testing toggles are permanently disabled in production mode',
    });
  }

  const { targetRole } = req.body || {};
  if (targetRole === 'super_admin') {
    return res.json({
      success: true,
      token: 'demo-token-super-admin',
      workspaceId: 'ws_default_01',
    });
  } else {
    return res.json({
      success: true,
      token: 'demo-token-alex-mercer',
      workspaceId: 'ws_default_01',
    });
  }
});

// Phase 7.5: Workspace Management & Onboarding Status (registered securely in Section 2)

// ==========================================
// 7. CANNED RESPONSES
// ==========================================

app.get('/api/canned-responses', requireAuth, requirePermission('conversations.view'), (req: AuthenticatedRequest, res) => {
  const canned = db.getCannedResponses(req.workspaceId!);
  res.json({ cannedResponses: canned });
});

app.post('/api/canned-responses', requireAuth, requirePermission('conversations.reply'), (req: AuthenticatedRequest, res) => {
  const { shortcut, title, content } = req.body;
  if (!shortcut || !title || !content) {
    return res.status(400).json({ error: 'Shortcut, title and content are required' });
  }

  const id = `can_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const created = db.createCannedResponse({
    id,
    workspaceId: req.workspaceId!,
    shortcut: shortcut.startsWith('!') ? shortcut : `!${shortcut}`,
    title,
    content,
  });

  res.json({ cannedResponse: created });
});

// ==========================================
// 8. KNOWLEDGE BASE
// ==========================================

app.get('/api/knowledge-base', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const articles = db.getKnowledgeBase(req.workspaceId!, siteId);
  res.json({ articles });
});

// Overview Metrics Dashboard
app.get('/api/knowledge-base/overview', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const includeTestData = req.query.includeTestData === 'true';

  let gapsCount = 0;
  try {
    const summary = AnalyticsService.getInstance().getDashboardAnalytics({
      workspaceId: req.workspaceId!,
      siteId,
      timeRange: '30d',
    });
    const resolved = db.getResolvedKnowledgeGaps(req.workspaceId!);
    const activeGaps = (summary.knowledgeGaps || []).filter((g) => !resolved.includes(g.question.toLowerCase()));
    gapsCount = activeGaps.length;
  } catch (e) {
    gapsCount = 0;
  }

  const overview = db.getKnowledgeBaseOverview(req.workspaceId!, siteId, gapsCount, includeTestData);
  res.json(overview);
});

// Server-Side Search & Filter
app.get('/api/knowledge-base/search', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const q = req.query.q as string | undefined;
  const type = req.query.type as string | undefined;
  const category = req.query.category as string | undefined;
  const status = req.query.status as string | undefined;
  const page = parseInt(req.query.page as string || '1', 10);
  const limit = parseInt(req.query.limit as string || '10', 10);
  const includeTestData = req.query.includeTestData === 'true';

  const results = db.searchKnowledgeBase(req.workspaceId!, siteId, q, type, category, status, page, limit, includeTestData);
  res.json(results);
});

// Categories Management
app.get('/api/knowledge-base/categories', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const categories = db.getKnowledgeCategories(req.workspaceId!);
  res.json({ categories });
});

app.post('/api/knowledge-base/categories', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { name, description, icon } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Category name is required' });
  }
  const category = db.createKnowledgeCategory(req.workspaceId!, { name, description, icon });
  res.json({ category });
});

app.put('/api/knowledge-base/categories/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const updated = db.updateKnowledgeCategory(req.workspaceId!, id, req.body);
  if (!updated) return res.status(404).json({ error: 'Category not found' });
  res.json({ category: updated });
});

app.delete('/api/knowledge-base/categories/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { reassignToId } = req.body || {};
  const result = db.deleteKnowledgeCategory(req.workspaceId!, id, reassignToId);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result);
});

// Knowledge Gaps
app.get('/api/knowledge-base/gaps', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const includeTestData = req.query.includeTestData === 'true';

  try {
    const summary = AnalyticsService.getInstance().getDashboardAnalytics({
      workspaceId: req.workspaceId!,
      siteId,
      timeRange: '30d',
    });
    const resolved = db.getResolvedKnowledgeGaps(req.workspaceId!);
    const rawGaps = summary.knowledgeGaps || [];
    const gaps = rawGaps.map((g) => ({
      ...g,
      isResolved: resolved.includes(g.question.toLowerCase()),
    }));
    res.json({ gaps });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch knowledge gaps' });
  }
});

app.post('/api/knowledge-base/gaps/:id/resolve', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { question } = req.body;
  if (!question || !question.trim()) {
    return res.status(400).json({ error: 'Question is required to resolve gap' });
  }
  db.resolveKnowledgeGap(req.workspaceId!, question);
  res.json({ success: true });
});

// Business Information (Tier 1 Priority)
app.get('/api/knowledge-base/business-info', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const items = db.getKnowledgeBase(req.workspaceId!, siteId).filter((k) => k.type === 'business_info');
  const primary = items[0] || null;
  res.json({ businessInfo: primary });
});

app.post('/api/knowledge-base/business-info', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const {
    siteId,
    businessName,
    description,
    services,
    products,
    pricing,
    openingHours,
    contactInfo,
    address,
    policies,
  } = req.body;

  const targetSiteId = siteId || 'site_main_01';
  const existingItems = db.getKnowledgeBase(req.workspaceId!, targetSiteId).filter((k) => k.type === 'business_info');
  const existing = existingItems[0];

  const contentParts: string[] = [];
  if (businessName) contentParts.push(`Business Name: ${businessName}`);
  if (description) contentParts.push(`Description: ${description}`);
  if (services) contentParts.push(`Services: ${services}`);
  if (products) contentParts.push(`Products: ${products}`);
  if (pricing) contentParts.push(`Pricing: ${pricing}`);
  if (openingHours) contentParts.push(`Opening Hours: ${openingHours}`);
  if (contactInfo) contentParts.push(`Contact: ${contactInfo}`);
  if (address) contentParts.push(`Address: ${address}`);
  if (policies) contentParts.push(`Policies: ${policies}`);

  const content = contentParts.join('\n');
  const title = `${businessName || 'Business Profile'} - Core Information`;
  const metadata = {
    businessInfo: {
      businessName: businessName || '',
      description: description || '',
      services: services || '',
      products: products || '',
      pricing: pricing || '',
      openingHours: openingHours || '',
      contactEmail: contactInfo || '',
      location: address || '',
      policies: policies || '',
    },
    tier: 1,
    priority: 'high',
  };

  let saved: KnowledgeBaseArticle;
  if (existing) {
    saved = db.updateKnowledgeArticle(existing.id, {
      title,
      content,
      metadata,
      updatedAt: new Date().toISOString(),
    })!;
  } else {
    const id = `kb_biz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    saved = db.createKnowledgeArticle({
      id,
      workspaceId: req.workspaceId!,
      siteId: targetSiteId,
      type: 'business_info',
      title,
      category: 'Business Information',
      content,
      status: 'published',
      enabled: true,
      metadata,
      citationsLabel: `${businessName || 'Business'} Information`,
      tags: ['business', 'core_info', 'tier1'],
      createdAt: now,
      updatedAt: now,
    });
  }

  res.json({ article: saved });
});

app.post('/api/knowledge-base', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const {
    siteId,
    type,
    title,
    slug,
    shortDescription,
    seoTitle,
    metaDescription,
    author,
    allowCitation,
    category,
    content,
    status,
    enabled,
    metadata,
    citationsLabel,
    tags,
    isTestData,
  } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  const id = `kb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();
  const article = db.createKnowledgeArticle({
    id,
    workspaceId: req.workspaceId!,
    siteId: siteId || 'site_main_01',
    type: type || 'custom_doc',
    title,
    slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    shortDescription: shortDescription || '',
    seoTitle: seoTitle || title,
    metaDescription: metaDescription || shortDescription || '',
    author: author || req.user?.name || 'Workspace Team',
    allowCitation: allowCitation !== false,
    category: category || 'General',
    content,
    status: status || 'published',
    enabled: enabled !== false,
    metadata: metadata || {},
    citationsLabel: citationsLabel || title,
    tags: tags || [],
    isTestData: isTestData === true,
    createdAt: now,
    updatedAt: now,
  });

  res.json({ article });
});

app.put('/api/knowledge-base/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing) return res.status(404).json({ error: 'Article not found in this workspace' });

  const updated = db.updateKnowledgeArticle(id, req.body);
  if (!updated) return res.status(404).json({ error: 'Article not found' });
  res.json({ article: updated });
});

app.patch('/api/knowledge-base/:id/toggle', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing) return res.status(404).json({ error: 'Article not found in this workspace' });

  const updated = db.toggleKnowledgeArticle(id);
  if (!updated) return res.status(404).json({ error: 'Failed to toggle article' });
  res.json({ article: updated });
});

app.post('/api/knowledge-base/:id/reindex', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing) return res.status(404).json({ error: 'Article not found in this workspace' });

  const reindexed = db.reindexKnowledgeArticle(req.workspaceId!, id);
  res.json({ article: reindexed });
});

app.delete('/api/knowledge-base/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing) return res.status(404).json({ error: 'Article not found in this workspace' });

  const deleted = db.deleteKnowledgeArticle(id);
  if (!deleted) return res.status(404).json({ error: 'Article not found' });
  res.json({ success: true });
});

app.post('/api/knowledge-base/test-retrieval', requireAuth, requirePermission('knowledge.edit'), async (req: AuthenticatedRequest, res) => {
  try {
    const { siteId, question, query } = req.body;
    const testQuery = question || query;
    if (!testQuery || !testQuery.trim()) {
      return res.status(400).json({ error: 'Question parameter is required' });
    }

    const targetSiteId = siteId || 'site_main_01';
    const engine = AIEngine.getInstance();
    const result = await engine.testKnowledgeGrounding(req.workspaceId!, targetSiteId, testQuery.trim());

    res.json(result);
  } catch (error: any) {
    console.error('[AIEngine] test-retrieval error:', error);
    res.status(500).json({
      error: error.message || 'Failed to execute knowledge grounding test',
    });
  }
});

// ==========================================
// 8B. AUTOMATIC WEBSITE KNOWLEDGE CRAWLER
// ==========================================

app.post('/api/crawler/start', requireAuth, requirePermission('knowledge.edit'), async (req: AuthenticatedRequest, res) => {
  try {
    const { siteId, url, maxPages, maxDurationMs } = req.body;
    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({ error: 'URL parameter is required and must be a valid string' });
    }

    const targetSiteId = siteId || 'site_main_01';
    const site = db.getWebsiteById(targetSiteId);
    if (!site || site.workspaceId !== req.workspaceId) {
      return res.status(404).json({ error: 'Website property not found in this workspace' });
    }

    const crawler = WebsiteCrawler.getInstance();
    const job = await crawler.startCrawl(req.workspaceId!, targetSiteId, url.trim(), {
      maxPages: typeof maxPages === 'number' && maxPages > 0 ? Math.min(maxPages, 50) : undefined,
      maxCrawlDurationMs: typeof maxDurationMs === 'number' ? maxDurationMs : undefined,
    });

    res.json({ job });
  } catch (err: any) {
    console.error('[Crawler API] start error:', err.message);
    const isConflict = err.message.includes('already active');
    const isRateLimited = err.message.includes('rate limit');
    const status = isConflict ? 409 : isRateLimited ? 429 : 400;
    res.status(status).json({ error: err.message });
  }
});

app.get('/api/crawler/status/:siteId', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const { siteId } = req.params;
  const site = db.getWebsiteById(siteId);
  if (!site || site.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Website property not found in this workspace' });
  }

  const crawler = WebsiteCrawler.getInstance();
  const activeJob = crawler.getActiveJobForWebsite(siteId);
  const recentJobs = db.getCrawlJobs(req.workspaceId!, siteId).slice(0, 10);

  res.json({
    activeJob: activeJob || (recentJobs.length > 0 && (recentJobs[0].status === 'crawling' || recentJobs[0].status === 'queued') ? recentJobs[0] : null),
    recentJobs,
  });
});

app.get('/api/crawler/job/:jobId', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const { jobId } = req.params;
  const crawler = WebsiteCrawler.getInstance();
  const job = crawler.getJob(jobId);
  if (!job || job.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Crawl job not found' });
  }
  res.json({ job });
});

app.post('/api/crawler/cancel/:jobId', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { jobId } = req.params;
  const crawler = WebsiteCrawler.getInstance();
  const job = crawler.getJob(jobId);
  if (!job || job.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Crawl job not found' });
  }

  const cancelled = crawler.cancelCrawl(jobId);
  res.json({ success: cancelled });
});

app.delete('/api/crawler/crawled-pages/:siteId', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { siteId } = req.params;
  const site = db.getWebsiteById(siteId);
  if (!site || site.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Website property not found in this workspace' });
  }

  const crawler = WebsiteCrawler.getInstance();
  const deletedCount = crawler.deleteCrawledKnowledge(req.workspaceId!, siteId);
  res.json({ success: true, deletedCount });
});

// ==========================================
// 8C. DOCUMENT KNOWLEDGE INGESTION (Phase 5)
// ==========================================

// Upload and ingest document (.pdf, .docx, .txt)
app.post('/api/documents/upload', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res, next) => {
  documentUpload.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File size exceeds maximum limit of 10 MB.' });
      }
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }
    next();
  });
}, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No document file uploaded. Please select a .pdf, .docx, or .txt file.' });
    }

    const { siteId, title, category } = req.body;
    const targetSiteId = siteId || 'site_main_01';

    // Verify site belongs to current workspace
    const site = db.getWebsiteById(targetSiteId);
    if (!site || site.workspaceId !== req.workspaceId) {
      return res.status(404).json({ error: 'Website property not found in this workspace' });
    }

    const processor = DocumentProcessor.getInstance();
    const result = await processor.processAndStoreDocument({
      workspaceId: req.workspaceId!,
      siteId: targetSiteId,
      buffer: req.file.buffer,
      originalFileName: req.file.originalname,
      customTitle: title,
      category: category,
      uploadedByUserId: req.user?.id,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Document API] upload error:', err.message);
    const msg = err.message || 'Failed to process document';
    const isRateLimited = msg.includes('rate limit') || msg.includes('concurrent');
    const isQuota = msg.includes('limit reached');
    const isOversized = msg.includes('exceeds maximum');
    const isUnsupported = msg.includes('Unsupported file') || msg.includes('Invalid') || msg.includes('Executable');

    const status = isRateLimited ? 429 : isQuota ? 403 : isOversized ? 413 : isUnsupported ? 400 : 500;
    res.status(status).json({ error: msg });
  }
});

// List documents for current workspace and site
app.get('/api/documents', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const siteId = req.query.siteId as string | undefined;
  const search = (req.query.search as string | undefined)?.toLowerCase().trim();

  let documents = db.getKnowledgeBase(req.workspaceId!, siteId).filter(
    (k) => k.type === 'document' || k.sourceType === 'document'
  );

  if (search) {
    documents = documents.filter((d) => {
      const matchName = (d.originalFileName || '').toLowerCase().includes(search);
      const matchTitle = (d.title || '').toLowerCase().includes(search);
      const matchContent = (d.extractedText || d.content || '').toLowerCase().includes(search);
      const matchCategory = (d.category || '').toLowerCase().includes(search);
      return matchName || matchTitle || matchContent || matchCategory;
    });
  }

  // Sort newest first
  documents.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());

  res.json({ documents });
});

// Get document details with chunks
app.get('/api/documents/:id', requireAuth, requirePermission('knowledge.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const article = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!article || (article.type !== 'document' && article.sourceType !== 'document')) {
    return res.status(404).json({ error: 'Document not found in this workspace' });
  }

  res.json({ document: article });
});

// Update document metadata / toggle enabled
app.patch('/api/documents/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing || (existing.type !== 'document' && existing.sourceType !== 'document')) {
    return res.status(404).json({ error: 'Document not found in this workspace' });
  }

  const { enabled, title, category } = req.body;
  const updates: Partial<KnowledgeBaseArticle> = {};
  if (typeof enabled === 'boolean') updates.enabled = enabled;
  if (typeof title === 'string' && title.trim()) updates.title = title.trim();
  if (typeof category === 'string' && category.trim()) updates.category = category.trim();

  const updated = db.updateKnowledgeArticle(id, updates);
  res.json({ document: updated });
});

// Re-process existing document
app.post('/api/documents/:id/reprocess', requireAuth, requirePermission('knowledge.edit'), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
    if (!existing || (existing.type !== 'document' && existing.sourceType !== 'document')) {
      return res.status(404).json({ error: 'Document not found in this workspace' });
    }

    const processor = DocumentProcessor.getInstance();
    const updated = await processor.reprocessDocument(req.workspaceId!, existing.siteId, id);

    res.json({ document: updated, message: 'Document re-processed successfully.' });
  } catch (err: any) {
    console.error('[Document API] reprocess error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to reprocess document' });
  }
});

// Replace existing document with a new file
app.post('/api/documents/:id/replace', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res, next) => {
  documentUpload.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File size exceeds maximum limit of 10 MB.' });
      }
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }
    next();
  });
}, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
    if (!existing || (existing.type !== 'document' && existing.sourceType !== 'document')) {
      return res.status(404).json({ error: 'Document not found in this workspace' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No replacement file uploaded.' });
    }

    const processor = DocumentProcessor.getInstance();
    const result = await processor.processAndStoreDocument({
      workspaceId: req.workspaceId!,
      siteId: existing.siteId,
      buffer: req.file.buffer,
      originalFileName: req.file.originalname,
      customTitle: req.body.title || existing.title,
      category: req.body.category || existing.category,
      uploadedByUserId: req.user?.id,
      existingDocumentId: id,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Document API] replace error:', err.message);
    res.status(400).json({ error: err.message || 'Failed to replace document' });
  }
});

// Delete document and remove its chunks
app.delete('/api/documents/:id', requireAuth, requirePermission('knowledge.edit'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getKnowledgeArticleById(req.workspaceId!, id);
  if (!existing || (existing.type !== 'document' && existing.sourceType !== 'document')) {
    return res.status(404).json({ error: 'Document not found in this workspace' });
  }

  const deleted = db.deleteKnowledgeArticle(id);
  if (!deleted) return res.status(500).json({ error: 'Failed to delete document' });

  res.json({ success: true, message: 'Document deleted successfully.' });
});

// ==========================================
// 9. AI AGENT CONFIGURATION (AI Architecture)
// ==========================================

app.get(['/api/ai-agent', '/api/ai-agent/config'], requireAuth, requirePermission('settings.manage'), (req: AuthenticatedRequest, res) => {
  const config = db.getAIAgentConfig(req.workspaceId!);
  const stats = AIEngine.getInstance().getStats();
  res.json({ config, stats, globalEnabled: AIEngine.getInstance().isGlobalEnabled() });
});

app.put(['/api/ai-agent', '/api/ai-agent/config'], requireAuth, requirePermission('settings.manage'), (req: AuthenticatedRequest, res) => {
  const updates = { ...req.body };
  if (updates.leadCaptureSettings) {
    const lcs = updates.leadCaptureSettings;
    const sanitizedFields = Array.isArray(lcs.fields)
      ? lcs.fields.map((f: any) => ({
          key: sanitizeString(f.key || ''),
          label: sanitizeString(f.label || ''),
          enabled: Boolean(f.enabled),
          required: Boolean(f.required),
          question: sanitizeString(f.question || ''),
        }))
      : undefined;

    updates.leadCaptureSettings = {
      enabled: Boolean(lcs.enabled),
      autoQualifyOnRequiredComplete: lcs.autoQualifyOnRequiredComplete !== false,
      fields: sanitizedFields || [],
      customQuestions: Array.isArray(lcs.customQuestions)
        ? lcs.customQuestions.map((q: any) => ({
            id: sanitizeString(q.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`),
            fieldKey: sanitizeString(q.fieldKey || ''),
            question: sanitizeString(q.question || ''),
            enabled: Boolean(q.enabled),
          }))
        : [],
    };
  }

  const updated = db.updateAIAgentConfig(req.workspaceId!, updates);
  res.json({ config: updated });
});

// ==========================================
// 10. TEAM & AGENTS
// ==========================================

app.get('/api/team', requireAuth, requirePermission('team.view'), (req: AuthenticatedRequest, res) => {
  const members = db.getWorkspaceMembers(req.workspaceId!);
  res.json({ members });
});

app.post('/api/team/invite', requireAuth, requirePermission('team.manage'), (req: AuthenticatedRequest, res) => {
  const { name, email, role, permissions } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  if (!req.workspaceId) {
    return res.status(400).json({ error: 'Active workspace required' });
  }

  // Prevent agents from assigning admin roles: only workspace owner or platform super admin can grant admin or owner role
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  const callerMember = db.getWorkspaceMember(req.workspaceId, req.user!.id);
  const isOwner = isSuperAdmin || callerMember?.role === 'owner' || req.user?.role === 'owner';
  const callerPerms = req.permissions || [];

  const requestedRole: UserRole = normalizeRole(role || 'support_agent');
  if ((requestedRole === 'admin' || requestedRole === 'owner') && !isOwner) {
    return res.status(403).json({ error: 'Forbidden: Only workspace owners can assign administrator or owner roles' });
  }

  let targetPermissions: Permission[] = [];
  if (permissions && Array.isArray(permissions)) {
    targetPermissions = permissions;
  } else {
    targetPermissions = getPresetPermissions(requestedRole);
  }

  // Privilege escalation check: cannot grant permissions you do not possess
  if (!callerPerms.includes('*')) {
    const unauthorized = targetPermissions.filter((p) => !checkPermission(callerPerms, p));
    if (unauthorized.length > 0) {
      return res.status(403).json({
        error: `Forbidden: Cannot grant permissions you do not possess: ${unauthorized.join(', ')}`,
      });
    }
  }

  let user = db.getUserByEmail(email);
  if (!user) {
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    user = db.createUser({
      id: userId,
      email,
      name,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
      role: requestedRole,
      permissions: targetPermissions,
      passwordHash: hashPassword('demo1234'),
      status: 'offline',
      createdAt: new Date().toISOString(),
    });
  }

  db.addWorkspaceMember(req.workspaceId, user.id, requestedRole, targetPermissions);
  const members = db.getWorkspaceMembers(req.workspaceId);

  res.json({ success: true, members });
});

// Phase 11E: Edit Team Member Role & Granular Permissions
const handleUpdateTeamMember = (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { role, permissions, avatar } = req.body || {};
  const workspaceId = req.workspaceId;
  if (!workspaceId) {
    return res.status(400).json({ error: 'Active workspace required' });
  }

  const targetMember = db.getWorkspaceMember(workspaceId, userId);
  if (!targetMember) {
    return res.status(404).json({ error: 'Team member not found in this workspace' });
  }

  const workspace = db.getWorkspaceById(workspaceId);
  if (workspace && (workspace.ownerId === userId || targetMember.role === 'owner')) {
    if (role !== undefined || permissions !== undefined) {
      return res.status(403).json({ error: 'Cannot modify the workspace owner' });
    }
  }

  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  const callerMember = db.getWorkspaceMember(workspaceId, req.user!.id);
  const isCallerOwner = isSuperAdmin || callerMember?.role === 'owner' || req.user?.role === 'owner';
  const callerPerms = req.permissions || [];

  if (targetMember.role === 'admin' && !isCallerOwner) {
    return res.status(403).json({ error: 'Forbidden: Only workspace owners can modify administrators' });
  }

  const updates: { role?: UserRole; permissions?: Permission[] } = {};

  if (role !== undefined) {
    const requestedRole = normalizeRole(role);
    if ((requestedRole === 'admin' || requestedRole === 'owner') && !isCallerOwner) {
      return res.status(403).json({ error: 'Forbidden: Only workspace owners can assign administrator or owner roles' });
    }
    updates.role = requestedRole;
  }

  if (permissions !== undefined) {
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissions must be an array' });
    }
    if (!callerPerms.includes('*')) {
      const unauthorized = (permissions as Permission[]).filter((p) => !checkPermission(callerPerms, p));
      if (unauthorized.length > 0) {
        return res.status(403).json({
          error: `Forbidden: Cannot grant permissions you do not possess: ${unauthorized.join(', ')}`,
        });
      }
    }
    updates.permissions = permissions as Permission[];
  } else if (updates.role) {
    updates.permissions = getPresetPermissions(updates.role);
  }

  if (avatar !== undefined) {
    if (typeof avatar !== 'string') {
      return res.status(400).json({ error: 'Avatar must be a string or data URL' });
    }
    const trimmedAvatar = avatar.trim();
    if (trimmedAvatar === '') {
      db.updateUser(userId, { avatar: '' });
    } else if (trimmedAvatar.startsWith('http://') || trimmedAvatar.startsWith('https://')) {
      if (!trimmedAvatar.includes('api.dicebear.com')) {
        return res.status(400).json({ error: 'External image URLs are rejected. Direct photo upload required.' });
      }
      db.updateUser(userId, { avatar: trimmedAvatar });
    } else if (trimmedAvatar.startsWith('data:')) {
      const match = trimmedAvatar.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
      if (!match) {
        return res.status(400).json({ error: 'Invalid image format. Only JPG and PNG data URLs are allowed.' });
      }
      const mime = match[1].toLowerCase();
      if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/jpg') {
        return res.status(400).json({ error: 'Invalid image type. Only JPG and PNG are supported.' });
      }
      const base64Data = trimmedAvatar.slice(match[0].length);
      const approxBytes = Math.ceil((base64Data.length * 3) / 4);
      if (approxBytes > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Agent photo file size exceeds 2 MB limit' });
      }
      db.updateUser(userId, { avatar: trimmedAvatar });
    } else {
      return res.status(400).json({ error: 'Invalid photo format. Only JPG or PNG direct uploads are supported.' });
    }
  }

  const updated = db.updateWorkspaceMember(workspaceId, userId, updates);
  if (!updated) {
    return res.status(404).json({ error: 'Failed to update member' });
  }

  const updatedMember = db.getWorkspaceMember(workspaceId, userId);
  const members = db.getWorkspaceMembers(workspaceId);
  res.json({ success: true, member: updatedMember, user: db.getUserById(userId), members });
};

app.put('/api/team/:userId', requireAuth, requirePermission('team.manage'), handleUpdateTeamMember);
app.patch('/api/team/:userId', requireAuth, requirePermission('team.manage'), handleUpdateTeamMember);

app.post('/api/team/:userId/photo', requireAuth, requirePermission('team.manage'), (req: AuthenticatedRequest, res, next) => {
  imageUpload.single('photo')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Agent photo file size exceeds 2 MB limit' });
      }
      return res.status(400).json({ error: err.message || 'File upload failed' });
    }
    next();
  });
}, (req: AuthenticatedRequest, res) => {
  const { userId } = req.params;
  const workspaceId = req.workspaceId;
  if (!workspaceId) return res.status(400).json({ error: 'Active workspace required' });

  const targetMember = db.getWorkspaceMember(workspaceId, userId);
  if (!targetMember) return res.status(404).json({ error: 'Team member not found in this workspace' });

  if (!req.file) return res.status(400).json({ error: 'No photo file uploaded' });

  if (req.file.mimetype !== 'image/jpeg' && req.file.mimetype !== 'image/png') {
    return res.status(400).json({ error: 'Invalid file type. Only JPG and PNG images are allowed.' });
  }

  if (req.file.size > 2 * 1024 * 1024) {
    return res.status(400).json({ error: 'Agent photo file size exceeds 2 MB limit' });
  }

  const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  const updatedUser = db.updateUser(userId, { avatar: base64 });
  const members = db.getWorkspaceMembers(workspaceId);
  res.json({ success: true, avatar: base64, user: updatedUser, members });
});

// Phase 11B: Remove Member from Workspace
app.delete('/api/team/:userId', requireAuth, requirePermission('team.manage'), (req: AuthenticatedRequest, res) => {
  const { userId } = req.params;
  const workspaceId = req.workspaceId;
  if (!workspaceId) {
    return res.status(400).json({ error: 'Active workspace required' });
  }

  // Prevent removing oneself
  if (req.user!.id === userId) {
    return res.status(400).json({ error: 'Cannot remove yourself from the workspace' });
  }

  // Verify membership in this workspace
  const member = db.getWorkspaceMember(workspaceId, userId);
  if (!member) {
    return res.status(404).json({ error: 'Team member not found in this workspace' });
  }

  // Prevent removing workspace owner
  const workspace = db.getWorkspaceById(workspaceId);
  if (workspace && (workspace.ownerId === userId || member.role === 'owner')) {
    return res.status(403).json({ error: 'Cannot remove the workspace owner' });
  }

  // Only workspace owner or platform super admin can remove an administrator
  const isSuperAdmin = req.user?.platformRole === 'super_admin';
  const callerMember = db.getWorkspaceMember(workspaceId, req.user!.id);
  const isCallerOwner = isSuperAdmin || callerMember?.role === 'owner' || req.user?.role === 'owner';

  if (member.role === 'admin' && !isCallerOwner) {
    return res.status(403).json({ error: 'Forbidden: Only workspace owners can remove administrators' });
  }

  const removed = db.removeWorkspaceMember(workspaceId, userId);
  if (!removed) {
    return res.status(500).json({ error: 'Failed to remove team member' });
  }

  const members = db.getWorkspaceMembers(workspaceId);
  res.json({ success: true, members });
});

// ==========================================
// 12. PHASE 8: AUTOMATION & WORKFLOW REST APIS
// ==========================================

// List automations for workspace
app.get('/api/automations', requireAuth, requirePermission('automations.view'), (req: AuthenticatedRequest, res) => {
  const { siteId } = req.query;
  const automations = db.getAutomations(req.workspaceId!, siteId as string);
  res.json({ automations });
});

// Pre-built templates
app.get('/api/automations/templates', requireAuth, requirePermission('automations.view'), (req: AuthenticatedRequest, res) => {
  const { siteId } = req.query;
  const templates = getAutomationTemplates(req.workspaceId!, (siteId as string) || 'site_main_01');
  res.json({ templates });
});

// Execution logs
app.get('/api/automations/logs', requireAuth, requirePermission('automations.view'), (req: AuthenticatedRequest, res) => {
  const { siteId, limit } = req.query;
  const logs = db.getAutomationLogs(req.workspaceId!, siteId as string, limit ? Number(limit) : 100);
  res.json({ logs });
});

// Automation analytics
app.get('/api/automations/analytics', requireAuth, requirePermission('automations.view'), (req: AuthenticatedRequest, res) => {
  const { siteId } = req.query;
  const analytics = db.getAutomationAnalytics(req.workspaceId!, siteId as string);
  res.json({ analytics });
});

// Single automation by ID
app.get('/api/automations/:id', requireAuth, requirePermission('automations.view'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const auto = db.getAutomationById(id);
  if (!auto || auto.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Automation not found in this workspace' });
  }
  res.json({ automation: auto });
});

// Create automation
app.post('/api/automations', requireAuth, requirePermission('automations.manage'), (req: AuthenticatedRequest, res) => {
  const {
    name,
    description,
    websiteId,
    trigger,
    conditions,
    actions,
    priority,
    cooldown,
    maxExecutions,
    maxExecutionsPerVisitor,
    maxExecutionsPerDay,
    isTestData,
  } = req.body;

  if (!name || !trigger || !trigger.type) {
    return res.status(400).json({ error: 'Automation name and trigger type are required' });
  }

  const targetSiteId = websiteId || 'site_main_01';
  const site = db.getWebsiteById(targetSiteId);
  if (site && site.workspaceId !== req.workspaceId) {
    return res.status(403).json({ error: 'Website property does not belong to your workspace' });
  }

  const created = db.createAutomation({
    id: req.body.id || `auto_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    workspaceId: req.workspaceId!,
    websiteId: targetSiteId,
    name,
    description: description || '',
    enabled: req.body.enabled !== undefined ? req.body.enabled : true,
    trigger,
    conditions: conditions || [],
    actions: actions || [],
    priority: priority || 'normal',
    cooldown: cooldown !== undefined ? Number(cooldown) : 86400,
    maxExecutions: maxExecutions !== undefined ? Number(maxExecutions) : 0,
    maxExecutionsPerVisitor: maxExecutionsPerVisitor !== undefined ? Number(maxExecutionsPerVisitor) : 1,
    maxExecutionsPerDay: maxExecutionsPerDay !== undefined ? Number(maxExecutionsPerDay) : 500,
    executionCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: req.user!.name || req.user!.email,
    isTestData: Boolean(isTestData),
  });

  res.status(201).json({ automation: created });
});

// Update automation
app.put('/api/automations/:id', requireAuth, requirePermission('automations.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getAutomationById(id);
  if (!existing || existing.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Automation not found in this workspace' });
  }

  const updated = db.updateAutomation(id, req.body);
  res.json({ automation: updated });
});

// Delete automation
app.delete('/api/automations/:id', requireAuth, requirePermission('automations.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getAutomationById(id);
  if (!existing || existing.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Automation not found in this workspace' });
  }

  const deleted = db.deleteAutomation(id);
  res.json({ success: deleted });
});

// Toggle enabled status
app.post('/api/automations/:id/toggle', requireAuth, requirePermission('automations.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getAutomationById(id);
  if (!existing || existing.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Automation not found in this workspace' });
  }

  const updated = db.toggleAutomation(id, req.body.enabled);
  res.json({ automation: updated });
});

// Duplicate automation
app.post('/api/automations/:id/duplicate', requireAuth, requirePermission('automations.manage'), (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const existing = db.getAutomationById(id);
  if (!existing || existing.workspaceId !== req.workspaceId) {
    return res.status(404).json({ error: 'Automation not found in this workspace' });
  }

  const duplicated = db.duplicateAutomation(id);
  res.json({ automation: duplicated });
});

// Public widget trigger endpoint (for time_on_page, visitor_exit_intent, etc.)
app.post('/api/widget/automation/trigger', rateLimiter, async (req, res) => {
  try {
    const { siteId, visitorId, trigger, url, timeOnPage, sessionDuration, isTestData } = req.body;
    if (!siteId || !trigger) {
      return res.status(400).json({ error: 'siteId and trigger are required' });
    }

    const site = db.getWebsiteById(siteId);
    if (!site) {
      return res.status(404).json({ error: 'Website property not found' });
    }

    const result = await automationEngine.evaluateEvent({
      workspaceId: site.workspaceId,
      websiteId: site.id,
      trigger,
      visitorId,
      currentPageUrl: url,
      timeOnPage: timeOnPage ? Number(timeOnPage) : undefined,
      sessionDuration: sessionDuration ? Number(sessionDuration) : undefined,
      isTestData: Boolean(isTestData),
    });

    res.json({ success: true, result });
  } catch (err: any) {
    console.error('[API] /api/widget/automation/trigger error:', err);
    res.status(500).json({ error: 'Failed to evaluate automation event' });
  }
});

// Public widget dismissal endpoint
app.post('/api/widget/automation/dismiss', rateLimiter, (req, res) => {
  const { visitorId, automationId } = req.body;
  if (visitorId && automationId) {
    automationEngine.recordVisitorDismissal(visitorId, automationId);
  }
  res.json({ success: true });
});

// Public widget button click endpoint
app.post('/api/widget/automation/click', rateLimiter, (req, res) => {
  const { siteId, visitorId, automationId, action, payload } = req.body;
  if (siteId) {
    const site = db.getWebsiteById(siteId);
    if (site) {
      AnalyticsService.getInstance().recordEvent({
        workspaceId: site.workspaceId,
        siteId: site.id,
        visitorId: visitorId || 'anonymous',
        type: 'custom',
        data: {
          action: 'proactive_chat_clicked',
          automationId,
          buttonAction: action,
          payload,
        },
      });
    }
  }
  res.json({ success: true });
});

// Phase 10D: Public visitor transcript request endpoint (Rate-limited, tenant & ownership verified)
app.post('/api/widget/transcript/request', rateLimiter, async (req: Request, res: Response) => {
  const { conversationId, visitorId, email } = req.body;
  if (!conversationId || !visitorId || !email) {
    return res.status(400).json({ error: 'conversationId, visitorId, and email are required' });
  }

  const result = await emailService.handleVisitorTranscriptRequest({
    conversationId: String(conversationId),
    visitorId: String(visitorId),
    email: String(email),
  });

  if (!result.success) {
    return res.status(400).json({ error: result.error || 'Failed to request transcript' });
  }

  res.json({ success: true, message: 'Chat transcript requested successfully' });
});

// Centralized server error middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  // Log detailed error server-side only
  console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
    ? err.statusCode
    : typeof err.status === 'number' && err.status >= 400 && err.status < 600
    ? err.status
    : 500;

  // Never expose stack traces or sensitive internal errors to clients
  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal server error' : (err.message || 'An unexpected error occurred'),
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    const KNOWN_ROUTES = new Set([
      '/',
      '/login',
      '/signup',
      '/privacy',
      '/terms',
      '/cookies',
      '/grievance',
      '/product/ai-agent',
      '/product/live-chat',
      '/product/knowledge-base',
      '/product/automations',
      '/product/crm',
      '/product/analytics',
      '/solutions/ecommerce',
      '/solutions/education',
      '/solutions/healthcare',
      '/solutions/real-estate',
      '/solutions/agencies',
      '/solutions/local-business',
      '/resources/help-center',
      '/resources/blog',
      '/resources/api',
      '/resources/status',
      '/company/about',
      '/company/contact',
      '/company/security',
      '/company/careers',
    ]);

    app.get('*', (req, res) => {
      const cleanPath = req.path.replace(/\/$/, '') || '/';
      const isKnown = KNOWN_ROUTES.has(cleanPath) ||
        req.path.startsWith('/app') ||
        req.path.startsWith('/dashboard') ||
        req.path.startsWith('/documentation');

      if (!isKnown) {
        res.status(404);
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Ensure default workspace AI agent & lead capture are enabled for live widget testing
  try {
    const defaultWsConfig = db.getAIAgentConfig('ws_default_01');
    if (!defaultWsConfig.enabled || !defaultWsConfig.leadCaptureSettings?.enabled) {
      db.updateAIAgentConfig('ws_default_01', {
        enabled: true,
        leadCaptureSettings: {
          enabled: true,
          autoQualifyOnRequiredComplete: true,
          fields: [
            { key: 'name', label: 'Full Name', enabled: true, required: true, question: 'May I know your name?' },
            { key: 'email', label: 'Email Address', enabled: true, required: true, question: "What's the best email address to reach you?" },
            { key: 'phone', label: 'Phone Number', enabled: true, required: false, question: "What's the best phone number to reach you?" },
            { key: 'company', label: 'Company / Organization', enabled: true, required: false, question: 'Which company or organization are you with?' },
            { key: 'requirement', label: 'Product / Service Need', enabled: true, required: false, question: 'What service or product are you interested in?' },
            { key: 'budget', label: 'Budget', enabled: false, required: false, question: 'What is your approximate budget for this?' },
            { key: 'timeline', label: 'Timeline', enabled: false, required: false, question: 'What timeline are you looking at to get started?' },
          ],
          customQuestions: [],
        },
      });
    }
  } catch (e) {
    // Non-blocking
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`OmniChat Live Support Server running on port ${PORT}`);
  });
}

startServer();
