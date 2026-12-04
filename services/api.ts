import {
  User,
  Workspace,
  Website,
  Visitor,
  Conversation,
  Message,
  CannedResponse,
  KnowledgeBaseArticle,
  KnowledgeTestResult,
  AIAgentConfig,
  CrawlJob,
  DashboardStats,
  AuthResponse,
  Lead,
  CrmNote,
  CrmActivity,
  CrmCustomFieldDefinition,
  CrmDashboardMetrics,
  CrmDuplicateMatch,
  AnalyticsDashboardData,
  VisitorTimelineItem,
  CSATFeedback,
  AnalyticsTimeRange,
  Automation,
  AutomationLog,
  AutomationAnalytics,
  AdminOverviewData,
  AdminUsersResponse,
  AdminUserDetail,
  AdminWorkspacesResponse,
  AdminWorkspaceDetail,
  AdminAiUsageResponse,
  AdminAutomationsUsageResponse,
  AdminAuditLogsResponse,
  AdminSystemHealthResponse,
  AdminAiKillswitchResponse,
  AIAbuseConfig,
  SafetyTelemetry,
  AdminAiSafetyResponse,
  AdminAiSafetyConfigUpdateResponse,
  AdminAiSafetyActionResponse,
  PlanTier,
  WorkspaceStatus,
  AdminWebsiteListItem,
  AdminWebsitesResponse,
  AdminConversationsMetricsResponse,
  AdminVisitorsMetricsResponse,
  AdminLeadsMetricsResponse,
  PlatformSettings,
  AdminPlatformSettingsResponse,
  AdminInspectConversationResponse,
  KnowledgeCategory,
  KnowledgeBaseOverviewData,
  KnowledgeGapItem,
  WidgetCustomizationConfig,
  WorkspaceEmailConfig,
  CustomEmailRecipient,
  NotificationEventType,
  NotificationEventConfig,
  EmailTemplate,
  TranscriptSettings,
  EmailDeliveryLog,
  ConversationSummaryResult,
  SuggestedReplyResult,
  IntentIntelligenceResult,
  SentimentIntelligenceResult,
  NextActionResult,
  HandoffBriefResult,
  ResolutionDetectionResult,
  ConversationQualityResult,
  KnowledgeGap,
  KnowledgeGapStatus,
  BIDashboardData,
} from '../types';

const getStorageItem = (key: string): string | null => {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return null;
};

const setStorageItem = (key: string, value: string | null) => {
  if (typeof localStorage !== 'undefined') {
    try {
      if (value) {
        localStorage.setItem(key, value);
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  }
};

const API_BASE = typeof window !== 'undefined' ? '/api' : 'http://localhost:3000/api';

class ApiService {
  private token: string | null = null;
  private workspaceId: string | null = null;

  constructor() {
    this.token = getStorageItem('omnichat_token');
    this.workspaceId = getStorageItem('omnichat_workspace_id');
  }

  setToken(token: string | null) {
    this.token = token;
    setStorageItem('omnichat_token', token);
  }

  getToken(): string | null {
    return this.token;
  }

  setWorkspaceId(id: string | null) {
    this.workspaceId = id;
    setStorageItem('omnichat_workspace_id', id);
  }

  getWorkspaceId(): string | null {
    return this.workspaceId;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, retries = 2): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    const token = this.token || getStorageItem('omnichat_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const workspaceId = this.workspaceId || getStorageItem('omnichat_workspace_id');
    if (workspaceId) {
      headers['x-workspace-id'] = workspaceId;
    }

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
      });

      if (!res.ok) {
        if (res.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/signup') {
          this.setToken(null);
          this.setWorkspaceId(null);
        }
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP error ${res.status}`);
      }

      return await res.json();
    } catch (err: any) {
      const isNetworkError = err?.name === 'TypeError' || err?.message?.includes('Failed to fetch') || err?.message?.includes('NetworkError');
      if (isNetworkError && retries > 0) {
        const delay = (3 - retries) * 600;
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.request<T>(endpoint, options, retries - 1);
      }
      throw err;
    }
  }

  // Generic HTTP helpers
  get<T = any>(endpoint: string): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/api') ? endpoint.substring(4) : endpoint;
    return this.request<T>(cleanEndpoint, { method: 'GET' });
  }

  post<T = any>(endpoint: string, body?: any): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/api') ? endpoint.substring(4) : endpoint;
    return this.request<T>(cleanEndpoint, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  put<T = any>(endpoint: string, body?: any): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/api') ? endpoint.substring(4) : endpoint;
    return this.request<T>(cleanEndpoint, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  delete<T = any>(endpoint: string): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/api') ? endpoint.substring(4) : endpoint;
    return this.request<T>(cleanEndpoint, { method: 'DELETE' });
  }

  // Auth
  async signup(data: { name: string; email: string; password: string; businessName?: string }): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setWorkspaceId(res.workspace.id);
    return res;
  }

  async login(email: string, password?: string): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(res.token);
    this.setWorkspaceId(res.workspace.id);
    return res;
  }

  async loginWithGoogle(data: { idToken?: string; email: string; name?: string; avatar?: string }): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(res.token);
    this.setWorkspaceId(res.workspace.id);
    return res;
  }

  async getMe(): Promise<{ user: User; workspace: Workspace; workspaces: Workspace[] }> {
    return this.request<{ user: User; workspace: Workspace; workspaces: Workspace[] }>('/auth/me');
  }

  async updateUserStatus(status: 'online' | 'away' | 'offline'): Promise<{ success: boolean; user: User }> {
    return this.request<{ success: boolean; user: User }>('/users/me/status', {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.setToken(null);
      this.setWorkspaceId(null);
    }
  }

  // Workspaces
  async getWorkspaces(): Promise<{ workspaces: Workspace[] }> {
    return this.request<{ workspaces: Workspace[] }>('/workspaces');
  }

  async createWorkspace(data: { name: string; websiteUrl?: string; timezone?: string }): Promise<{ workspace: Workspace }> {
    return this.request<{ workspace: Workspace }>('/workspaces', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateWorkspace(id: string, data: Partial<Workspace>): Promise<{ workspace: Workspace }> {
    return this.request<{ workspace: Workspace }>(`/workspaces/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Websites
  async getWebsites(): Promise<{ websites: Website[] }> {
    return this.request<{ websites: Website[] }>('/websites');
  }

  async createWebsite(data: Partial<Website>): Promise<{ website: Website }> {
    return this.request<{ website: Website }>('/websites', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateWebsite(id: string, data: Partial<Website>): Promise<{ website: Website }> {
    return this.request<{ website: Website }>(`/websites/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteWebsite(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/websites/${id}`, {
      method: 'DELETE',
    });
  }

  async getWidgetConfig(id: string): Promise<{ siteId: string; widgetConfig: WidgetCustomizationConfig }> {
    return this.request<{ siteId: string; widgetConfig: WidgetCustomizationConfig }>(`/websites/${id}/widget-config`);
  }

  async updateWidgetConfig(id: string, widgetConfig: Partial<WidgetCustomizationConfig>): Promise<{ success: boolean; website: Website }> {
    return this.request<{ success: boolean; website: Website }>(`/websites/${id}/widget-config`, {
      method: 'PUT',
      body: JSON.stringify({ widgetConfig }),
    });
  }

  async duplicateWidget(id: string, name?: string): Promise<{ success: boolean; website: Website }> {
    return this.request<{ success: boolean; website: Website }>(`/websites/${id}/widget-duplicate`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  // Conversations
  async getConversations(filters?: {
    status?: string;
    siteId?: string;
    search?: string;
    view?: string;
    priority?: string;
    agentId?: string;
    tag?: string;
    includeTestData?: boolean;
  }): Promise<{ conversations: Conversation[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.siteId) params.append('siteId', filters.siteId);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.view) params.append('view', filters.view);
    if (filters?.priority) params.append('priority', filters.priority);
    if (filters?.agentId) params.append('agentId', filters.agentId);
    if (filters?.tag) params.append('tag', filters.tag);
    if (filters?.includeTestData) params.append('includeTestData', 'true');

    const qs = params.toString();
    return this.request<{ conversations: Conversation[] }>(`/conversations${qs ? `?${qs}` : ''}`);
  }

  async getInboxCounts(siteId?: string, includeTestData?: boolean): Promise<{ counts: Record<string, number> }> {
    const params = new URLSearchParams();
    if (siteId && siteId !== 'all') params.append('siteId', siteId);
    if (includeTestData) params.append('includeTestData', 'true');
    const qs = params.toString();
    return this.request<{ counts: Record<string, number> }>(`/conversations/counts${qs ? `?${qs}` : ''}`);
  }

  async getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[]; visitor?: Visitor }> {
    return this.request<{ conversation: Conversation; messages: Message[]; visitor?: Visitor }>(`/conversations/${id}`);
  }

  async sendMessage(conversationId: string, text: string, isInternalNote = false): Promise<{ message: Message; conversation: Conversation }> {
    return this.request<{ message: Message; conversation: Conversation }>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, isInternalNote }),
    });
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<{ conversation: Conversation }> {
    return this.request<{ conversation: Conversation }>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async getSuggestedReply(conversationId: string): Promise<{ suggestion: string; citations: string[] }> {
    return this.request<{ suggestion: string; citations: string[] }>(`/conversations/${conversationId}/suggest-reply`, {
      method: 'POST',
    });
  }

  async markConversationRead(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/conversations/${id}/read`, {
      method: 'POST',
    });
  }

  // Visitors
  async getVisitors(): Promise<{ visitors: Visitor[] }> {
    return this.request<{ visitors: Visitor[] }>('/visitors');
  }

  async initiateChat(visitorId: string, message: string): Promise<{ conversation: Conversation }> {
    return this.request<{ conversation: Conversation }>('/visitors/initiate-chat', {
      method: 'POST',
      body: JSON.stringify({ visitorId, message }),
    });
  }

  // Overview Stats
  async getStats(siteId?: string): Promise<DashboardStats> {
    const query = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request<DashboardStats>(`/overview/stats${query}`);
  }

  // Authoritative Live Presence
  async getLivePresence(siteId?: string): Promise<{ activeCount: number; visitors: any[]; siteCounts: Record<string, number> }> {
    const query = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request(`/presence${query}`);
  }

  // Phase 7: Analytics & Visitor Intelligence
  async getAnalyticsDashboard(params?: {
    siteId?: string;
    timeRange?: AnalyticsTimeRange;
    startDate?: string;
    endDate?: string;
  }): Promise<AnalyticsDashboardData> {
    const query = new URLSearchParams();
    if (params?.siteId && params.siteId !== 'all') query.append('siteId', params.siteId);
    if (params?.timeRange) query.append('timeRange', params.timeRange);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);

    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AnalyticsDashboardData>(`/analytics/dashboard${qs}`);
  }

  // Phase 10G: Business Intelligence Dashboard
  async getBIDashboard(params?: {
    siteId?: string;
    timeRange?: AnalyticsTimeRange;
    startDate?: string;
    endDate?: string;
  }): Promise<BIDashboardData> {
    const query = new URLSearchParams();
    if (params?.siteId && params.siteId !== 'all') query.append('siteId', params.siteId);
    if (params?.timeRange) query.append('timeRange', params.timeRange);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<BIDashboardData>(`/analytics/bi-dashboard${qs}`);
  }

  async getLiveVisitors(siteId?: string): Promise<{ liveVisitors: any[] }> {
    const qs = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request<{ liveVisitors: any[] }>(`/analytics/live-visitors${qs}`);
  }

  async getVisitorTimeline(visitorId: string): Promise<{ visitorId: string; timeline: VisitorTimelineItem[] }> {
    return this.request<{ visitorId: string; timeline: VisitorTimelineItem[] }>(
      `/analytics/visitor-timeline/${encodeURIComponent(visitorId)}`
    );
  }

  async submitCsat(conversationId: string, rating: number, comment?: string): Promise<{ success: boolean; feedback: CSATFeedback }> {
    return this.request<{ success: boolean; feedback: CSATFeedback }>('/widget/csat', {
      method: 'POST',
      body: JSON.stringify({ conversationId, rating, comment }),
    });
  }

  async purgeRetention(days = 90): Promise<{ success: boolean; days: number; deletedCount: number }> {
    return this.request<{ success: boolean; days: number; deletedCount: number }>('/analytics/retention/purge', {
      method: 'POST',
      body: JSON.stringify({ days }),
    });
  }

  getExportCsvUrl(type: 'visitors' | 'conversations' | 'leads' | 'pages', siteId?: string): string {
    const query = new URLSearchParams();
    if (siteId && siteId !== 'all') query.append('siteId', siteId);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return `${API_BASE}/analytics/export/${type}${qs}`;
  }

  // Phase 10G: BI Section Endpoints & Export
  async getAnalyticsSection<T = any>(
    section: string,
    params?: { siteId?: string; timeRange?: string; startDate?: string; endDate?: string }
  ): Promise<T> {
    const query = new URLSearchParams();
    if (params?.siteId && params.siteId !== 'all') query.append('siteId', params.siteId);
    if (params?.timeRange) query.append('timeRange', params.timeRange);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<T>(`/analytics/${section}${qs}`);
  }

  getExportBiUrl(
    format: 'csv' | 'json',
    section: string,
    params?: { siteId?: string; timeRange?: string; startDate?: string; endDate?: string }
  ): string {
    const query = new URLSearchParams();
    query.append('format', format);
    query.append('section', section);
    if (params?.siteId && params.siteId !== 'all') query.append('siteId', params.siteId);
    if (params?.timeRange) query.append('timeRange', params.timeRange);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    return `${API_BASE}/analytics/export?${query.toString()}`;
  }

  // Canned Responses
  async getCannedResponses(): Promise<{ cannedResponses: CannedResponse[] }> {
    return this.request<{ cannedResponses: CannedResponse[] }>('/canned-responses');
  }

  async createCannedResponse(data: { shortcut: string; title: string; content: string }): Promise<{ cannedResponse: CannedResponse }> {
    return this.request<{ cannedResponse: CannedResponse }>('/canned-responses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Knowledge Base
  async getKnowledgeBase(siteId?: string): Promise<{ articles: KnowledgeBaseArticle[] }> {
    const url = siteId ? `/knowledge-base?siteId=${encodeURIComponent(siteId)}` : '/knowledge-base';
    return this.request<{ articles: KnowledgeBaseArticle[] }>(url);
  }

  async getKnowledgeArticles(siteId?: string): Promise<{ articles: KnowledgeBaseArticle[] }> {
    return this.getKnowledgeBase(siteId);
  }

  async createKnowledgeArticle(data: Partial<KnowledgeBaseArticle>): Promise<{ article: KnowledgeBaseArticle }> {
    return this.request<{ article: KnowledgeBaseArticle }>('/knowledge-base', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateKnowledgeArticle(id: string, data: Partial<KnowledgeBaseArticle>): Promise<{ article: KnowledgeBaseArticle }> {
    return this.request<{ article: KnowledgeBaseArticle }>(`/knowledge-base/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async toggleKnowledgeArticle(id: string): Promise<{ article: KnowledgeBaseArticle }> {
    return this.request<{ article: KnowledgeBaseArticle }>(`/knowledge-base/${id}/toggle`, {
      method: 'PATCH',
    });
  }

  async deleteKnowledgeArticle(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/knowledge-base/${id}`, {
      method: 'DELETE',
    });
  }

  async testKnowledgeRetrieval(siteId: string, question: string): Promise<KnowledgeTestResult> {
    return this.request<KnowledgeTestResult>('/knowledge-base/test-retrieval', {
      method: 'POST',
      body: JSON.stringify({ siteId, question }),
    });
  }

  async getKnowledgeBaseOverview(siteId?: string, includeTestData?: boolean): Promise<KnowledgeBaseOverviewData> {
    const params = new URLSearchParams();
    if (siteId) params.append('siteId', siteId);
    if (includeTestData) params.append('includeTestData', 'true');
    const qs = params.toString();
    return this.request<KnowledgeBaseOverviewData>(`/knowledge-base/overview${qs ? `?${qs}` : ''}`);
  }

  async searchKnowledgeBase(params: {
    siteId?: string;
    q?: string;
    type?: string;
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
    includeTestData?: boolean;
  }): Promise<{ items: KnowledgeBaseArticle[]; total: number; page: number; limit: number; totalPages: number }> {
    const qs = new URLSearchParams();
    if (params.siteId) qs.append('siteId', params.siteId);
    if (params.q) qs.append('q', params.q);
    if (params.type) qs.append('type', params.type);
    if (params.category) qs.append('category', params.category);
    if (params.status) qs.append('status', params.status);
    if (params.page) qs.append('page', params.page.toString());
    if (params.limit) qs.append('limit', params.limit.toString());
    if (params.includeTestData) qs.append('includeTestData', 'true');
    const queryStr = qs.toString();
    return this.request<{ items: KnowledgeBaseArticle[]; total: number; page: number; limit: number; totalPages: number }>(
      `/knowledge-base/search${queryStr ? `?${queryStr}` : ''}`
    );
  }

  async getKnowledgeCategories(): Promise<{ categories: KnowledgeCategory[] }> {
    return this.request<{ categories: KnowledgeCategory[] }>('/knowledge-base/categories');
  }

  async createKnowledgeCategory(data: Partial<KnowledgeCategory>): Promise<{ category: KnowledgeCategory }> {
    return this.request<{ category: KnowledgeCategory }>('/knowledge-base/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateKnowledgeCategory(id: string, data: Partial<KnowledgeCategory>): Promise<{ category: KnowledgeCategory }> {
    return this.request<{ category: KnowledgeCategory }>(`/knowledge-base/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteKnowledgeCategory(id: string, reassignToId?: string): Promise<{ success: boolean; reassignedCount: number; error?: string }> {
    return this.request<{ success: boolean; reassignedCount: number; error?: string }>(`/knowledge-base/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify({ reassignToId }),
    });
  }

  async getKnowledgeGaps(siteId?: string, includeTestData?: boolean): Promise<{ gaps: (KnowledgeGapItem & { isResolved?: boolean })[] }> {
    const params = new URLSearchParams();
    if (siteId) params.append('siteId', siteId);
    if (includeTestData) params.append('includeTestData', 'true');
    const qs = params.toString();
    return this.request<{ gaps: (KnowledgeGapItem & { isResolved?: boolean })[] }>(`/knowledge-base/gaps${qs ? `?${qs}` : ''}`);
  }

  async resolveKnowledgeGap(id: string, question: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/knowledge-base/gaps/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  }

  async getBusinessInfo(siteId?: string): Promise<{ businessInfo: KnowledgeBaseArticle | null }> {
    const url = siteId ? `/knowledge-base/business-info?siteId=${encodeURIComponent(siteId)}` : '/knowledge-base/business-info';
    return this.request<{ businessInfo: KnowledgeBaseArticle | null }>(url);
  }

  async saveBusinessInfo(data: {
    siteId?: string;
    businessName: string;
    description: string;
    services?: string;
    products?: string;
    pricing?: string;
    openingHours?: string;
    contactInfo?: string;
    address?: string;
    policies?: string;
  }): Promise<{ article: KnowledgeBaseArticle }> {
    return this.request<{ article: KnowledgeBaseArticle }>('/knowledge-base/business-info', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async reindexKnowledgeArticle(id: string): Promise<{ article: KnowledgeBaseArticle }> {
    return this.request<{ article: KnowledgeBaseArticle }>(`/knowledge-base/${encodeURIComponent(id)}/reindex`, {
      method: 'POST',
    });
  }

  // Website Knowledge Crawler
  async startCrawl(siteId: string, url: string, maxPages?: number): Promise<{ job: CrawlJob }> {
    return this.request<{ job: CrawlJob }>('/crawler/start', {
      method: 'POST',
      body: JSON.stringify({ siteId, url, maxPages }),
    });
  }

  async getCrawlStatus(siteId: string): Promise<{ activeJob: CrawlJob | null; recentJobs: CrawlJob[] }> {
    return this.request<{ activeJob: CrawlJob | null; recentJobs: CrawlJob[] }>(`/crawler/status/${encodeURIComponent(siteId)}`);
  }

  async getCrawlJob(jobId: string): Promise<{ job: CrawlJob }> {
    return this.request<{ job: CrawlJob }>(`/crawler/job/${encodeURIComponent(jobId)}`);
  }

  async cancelCrawl(jobId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/crawler/cancel/${encodeURIComponent(jobId)}`, {
      method: 'POST',
    });
  }

  async deleteCrawledPages(siteId: string): Promise<{ success: boolean; deletedCount: number }> {
    return this.request<{ success: boolean; deletedCount: number }>(`/crawler/crawled-pages/${encodeURIComponent(siteId)}`, {
      method: 'DELETE',
    });
  }

  // Document Knowledge Ingestion (Phase 5)
  async uploadDocument(siteId: string, file: File, title?: string, category?: string): Promise<{
    article: KnowledgeBaseArticle;
    isDuplicate: boolean;
    isUnchanged: boolean;
    chunksCount: number;
    message: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('siteId', siteId);
    if (title) formData.append('title', title);
    if (category) formData.append('category', category);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || `HTTP error ${res.status}`);
    }

    return res.json();
  }

  async getDocuments(siteId?: string, search?: string): Promise<{ documents: KnowledgeBaseArticle[] }> {
    const params = new URLSearchParams();
    if (siteId) params.append('siteId', siteId);
    if (search) params.append('search', search);
    const qs = params.toString();
    return this.request<{ documents: KnowledgeBaseArticle[] }>(`/documents${qs ? `?${qs}` : ''}`);
  }

  async getDocument(id: string): Promise<{ document: KnowledgeBaseArticle }> {
    return this.request<{ document: KnowledgeBaseArticle }>(`/documents/${encodeURIComponent(id)}`);
  }

  async updateDocument(id: string, data: Partial<KnowledgeBaseArticle>): Promise<{ document: KnowledgeBaseArticle }> {
    return this.request<{ document: KnowledgeBaseArticle }>(`/documents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async reprocessDocument(id: string): Promise<{ document: KnowledgeBaseArticle; message: string }> {
    return this.request<{ document: KnowledgeBaseArticle; message: string }>(`/documents/${encodeURIComponent(id)}/reprocess`, {
      method: 'POST',
    });
  }

  async replaceDocument(id: string, file: File, title?: string, category?: string): Promise<{
    article: KnowledgeBaseArticle;
    isDuplicate: boolean;
    isUnchanged: boolean;
    chunksCount: number;
    message: string;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    if (category) formData.append('category', category);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(id)}/replace`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Replace failed' }));
      throw new Error(err.error || `HTTP error ${res.status}`);
    }

    return res.json();
  }

  async deleteDocument(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  // AI Agent Config
  async getAIAgentConfig(): Promise<{ config: AIAgentConfig }> {
    return this.request<{ config: AIAgentConfig }>('/ai-agent');
  }

  async updateAIAgentConfig(data: Partial<AIAgentConfig>): Promise<{ config: AIAgentConfig }> {
    return this.request<{ config: AIAgentConfig }>('/ai-agent', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Team
  async getTeam(): Promise<{ members: Array<{ user: User; role: string; joinedAt: string }> }> {
    return this.request<{ members: Array<{ user: User; role: string; joinedAt: string }> }>('/team');
  }

  async inviteTeamMember(data: { name: string; email: string; role: string; permissions?: string[] }): Promise<{ success: boolean; members: any[] }> {
    return this.request<{ success: boolean; members: any[] }>('/team/invite', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async inviteMember(email: string, role: string, permissions?: string[]): Promise<{ success: boolean; members: any[] }> {
    return this.inviteTeamMember({ email, name: email.split('@')[0], role, permissions });
  }

  async updateTeamMember(userId: string, data: { role?: string; permissions?: string[]; avatar?: string }): Promise<{ success: boolean; member: any; members: any[] }> {
    return this.request<{ success: boolean; member: any; members: any[] }>(`/team/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async removeMember(userId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/team/${userId}`, {
      method: 'DELETE',
    });
  }

  // Leads & Pipeline & CRM 2.0 (Phase 6 & 10F)
  async getLeads(params?: {
    status?: string;
    lifecycleStage?: string;
    operationalStatus?: string;
    priority?: string;
    assignedTo?: string;
    source?: string;
    tags?: string[] | string;
    intent?: string;
    category?: string;
    search?: string;
    siteId?: string;
    scoreMin?: number;
    scoreMax?: number;
    isConverted?: boolean;
    isLost?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
    includeTestData?: boolean;
  }): Promise<{ leads: Lead[]; total?: number; page?: number; limit?: number }> {
    const query = new URLSearchParams();
    if (params) {
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined && val !== null && val !== 'all' && val !== '') {
          query.set(key, String(val));
        }
      }
    }
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return this.request<{ leads: Lead[]; total?: number; page?: number; limit?: number }>(`/crm/leads${queryString}`);
  }

  async getLead(id: string): Promise<{ lead: Lead; notes?: CrmNote[]; activities?: CrmActivity[]; customFieldDefs?: CrmCustomFieldDefinition[] }> {
    return this.request<{ lead: Lead; notes?: CrmNote[]; activities?: CrmActivity[]; customFieldDefs?: CrmCustomFieldDefinition[] }>(`/crm/leads/${encodeURIComponent(id)}`);
  }

  async createLead(data: Partial<Lead>): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>('/crm/leads', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateLead(id: string, data: Partial<Lead>): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>(`/crm/leads/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteLead(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/crm/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async getCrmTimeline(leadId: string): Promise<{ timeline: CrmActivity[] }> {
    return this.request<{ timeline: CrmActivity[] }>(`/crm/leads/${encodeURIComponent(leadId)}/timeline`);
  }

  async getCrmNotes(leadId: string): Promise<{ notes: CrmNote[] }> {
    return this.request<{ notes: CrmNote[] }>(`/crm/leads/${encodeURIComponent(leadId)}/notes`);
  }

  async addCrmNote(leadId: string, text: string): Promise<{ note: CrmNote }> {
    return this.request<{ note: CrmNote }>(`/crm/leads/${encodeURIComponent(leadId)}/notes`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  }

  async deleteCrmNote(leadId: string, noteId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/crm/leads/${encodeURIComponent(leadId)}/notes/${encodeURIComponent(noteId)}`, {
      method: 'DELETE',
    });
  }

  async updateLeadStage(leadId: string, stage: string): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/stage`, {
      method: 'POST',
      body: JSON.stringify({ stage }),
    });
  }

  async assignLead(leadId: string, assignedTo: string | null): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/assign`, {
      method: 'POST',
      body: JSON.stringify({ assignedTo }),
    });
  }

  async scheduleFollowUp(leadId: string, nextFollowUpAt: string | null, followUpStatus?: string): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/follow-up`, {
      method: 'POST',
      body: JSON.stringify({ nextFollowUpAt, followUpStatus }),
    });
  }

  async updateLeadTags(leadId: string, action: 'add' | 'remove', tag: string): Promise<{ lead: Lead }> {
    return this.request<{ lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/tags`, {
      method: 'POST',
      body: JSON.stringify({ action, tag }),
    });
  }

  async convertLeadToCustomer(leadId: string): Promise<{ success: boolean; lead: Lead }> {
    return this.request<{ success: boolean; lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/convert`, {
      method: 'POST',
    });
  }

  async markLeadLost(leadId: string, reason: string): Promise<{ success: boolean; lead: Lead }> {
    return this.request<{ success: boolean; lead: Lead }>(`/crm/leads/${encodeURIComponent(leadId)}/lost`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async checkLeadDuplicates(data: { email?: string; phone?: string; visitorId?: string; excludeLeadId?: string }): Promise<{ possibleDuplicatesCount: number; duplicates: CrmDuplicateMatch[] }> {
    return this.request<{ possibleDuplicatesCount: number; duplicates: CrmDuplicateMatch[] }>('/crm/leads/duplicates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async mergeLeads(primaryLeadId: string, secondaryLeadId: string): Promise<{ success: boolean; lead: Lead }> {
    return this.request<{ success: boolean; lead: Lead }>('/crm/leads/merge', {
      method: 'POST',
      body: JSON.stringify({ primaryLeadId, secondaryLeadId }),
    });
  }

  async getCrmDashboard(includeTestData?: boolean): Promise<{ metrics: CrmDashboardMetrics }> {
    const qs = includeTestData ? '?includeTestData=true' : '';
    return this.request<{ metrics: CrmDashboardMetrics }>(`/crm/dashboard${qs}`);
  }

  async getCrmCustomFields(): Promise<{ customFields: CrmCustomFieldDefinition[] }> {
    return this.request<{ customFields: CrmCustomFieldDefinition[] }>('/crm/custom-fields');
  }

  async saveCrmCustomField(data: Partial<CrmCustomFieldDefinition>): Promise<{ customField: CrmCustomFieldDefinition }> {
    return this.request<{ customField: CrmCustomFieldDefinition }>('/crm/custom-fields', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteCrmCustomField(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/crm/custom-fields/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async aiQualifyLead(leadId: string): Promise<{
    success: boolean;
    qualificationSummary: string;
    intent: string;
    buyingSignals: string[];
    missingInformation: string[];
    recommendedNextStep: string;
    isAiGenerated: boolean;
  }> {
    return this.request<any>(`/crm/leads/${encodeURIComponent(leadId)}/ai/qualify`, {
      method: 'POST',
    });
  }

  async aiDraftFollowUp(leadId: string, instructions?: string): Promise<{
    success: boolean;
    subject: string;
    body: string;
    groundedSources: string[];
    isAiGenerated: boolean;
  }> {
    return this.request<any>(`/crm/leads/${encodeURIComponent(leadId)}/ai/draft-followup`, {
      method: 'POST',
      body: JSON.stringify({ instructions }),
    });
  }

  async aiSummarizeLead(leadId: string): Promise<{
    success: boolean;
    summary: string;
    keyHighlights: string[];
    riskOrUrgency: string;
    isAiGenerated: boolean;
  }> {
    return this.request<any>(`/crm/leads/${encodeURIComponent(leadId)}/ai/summary`, {
      method: 'POST',
    });
  }

  async getCrmAgents(): Promise<{ agents: User[] }> {
    return this.request<{ agents: User[] }>('/crm/agents');
  }

  // Conversation Intelligence (Phase 6)
  async updateConversationTags(id: string, tags: string[]): Promise<{ conversation: Conversation }> {
    return this.request<{ conversation: Conversation }>(`/conversations/${encodeURIComponent(id)}/tags`, {
      method: 'POST',
      body: JSON.stringify({ tags }),
    });
  }

  async triggerConversationHandoff(
    id: string,
    data: { handoffRequired: boolean; reason?: string; assignToMe?: boolean }
  ): Promise<{ conversation: Conversation }> {
    return this.request<{ conversation: Conversation }>(`/conversations/${encodeURIComponent(id)}/handoff`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async reanalyzeConversation(id: string): Promise<{ conversation: Conversation; lead?: Lead }> {
    return this.request<{ conversation: Conversation; lead?: Lead }>(`/conversations/${encodeURIComponent(id)}/analyze`, {
      method: 'POST',
    });
  }

  // Phase 7.5: Safe developer test data clearing
  async clearTestData(): Promise<{ success: boolean; message: string; result: any }> {
    return this.request<{ success: boolean; message: string; result: any }>('/dev/clear-test-data', {
      method: 'POST',
    });
  }

  // Phase 8: Automations & Workflows
  async getAutomations(siteId?: string): Promise<{ automations: Automation[] }> {
    const params = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request<{ automations: Automation[] }>(`/automations${params}`);
  }

  async getAutomationTemplates(siteId?: string): Promise<{ templates: Automation[] }> {
    const params = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request<{ templates: Automation[] }>(`/automations/templates${params}`);
  }

  async getAutomation(id: string): Promise<{ automation: Automation }> {
    return this.request<{ automation: Automation }>(`/automations/${encodeURIComponent(id)}`);
  }

  async createAutomation(data: Partial<Automation>): Promise<{ automation: Automation }> {
    return this.request<{ automation: Automation }>('/automations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAutomation(id: string, data: Partial<Automation>): Promise<{ automation: Automation }> {
    return this.request<{ automation: Automation }>(`/automations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAutomation(id: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/automations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async toggleAutomation(id: string, enabled?: boolean): Promise<{ automation: Automation }> {
    return this.request<{ automation: Automation }>(`/automations/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async duplicateAutomation(id: string): Promise<{ automation: Automation }> {
    return this.request<{ automation: Automation }>(`/automations/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    });
  }

  async getAutomationLogs(siteId?: string, limit?: number): Promise<{ logs: AutomationLog[] }> {
    const query = new URLSearchParams();
    if (siteId && siteId !== 'all') query.set('siteId', siteId);
    if (limit) query.set('limit', String(limit));
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<{ logs: AutomationLog[] }>(`/automations/logs${qs}`);
  }

  async getAutomationAnalytics(siteId?: string): Promise<{ analytics: AutomationAnalytics }> {
    const params = siteId && siteId !== 'all' ? `?siteId=${encodeURIComponent(siteId)}` : '';
    return this.request<{ analytics: AutomationAnalytics }>(`/automations/analytics${params}`);
  }

  // ============================================================================
  // Phase 9B & 9C: Super Admin Platform APIs
  // ============================================================================

  async getAdminOverview(includeTestData?: boolean): Promise<AdminOverviewData> {
    const qs = includeTestData ? '?includeTestData=true' : '';
    return this.request<AdminOverviewData>(`/admin/overview${qs}`);
  }

  async getAdminUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    role?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<AdminUsersResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.role && params.role !== 'all') query.set('platformRole', params.role);
    if (params?.sortBy) {
      const sort = params.sortOrder ? `${params.sortBy}_${params.sortOrder}` : params.sortBy;
      query.set('sort', sort);
    }
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AdminUsersResponse>(`/admin/users${qs}`);
  }

  async getAdminUser(id: string): Promise<AdminUserDetail> {
    return this.request<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`);
  }

  async updateAdminUserStatus(
    id: string,
    isSuspended: boolean
  ): Promise<{ success: boolean; user: any }> {
    return this.request<{ success: boolean; user: any }>(
      `/admin/users/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isSuspended, status: isSuspended ? 'suspended' : 'active' }),
      }
    );
  }

  async getAdminWorkspaces(params?: {
    page?: number;
    limit?: number;
    search?: string;
    plan?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<AdminWorkspacesResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.plan && params.plan !== 'all') query.set('plan', params.plan);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.sortBy) {
      const sort = params.sortOrder ? `${params.sortBy}_${params.sortOrder}` : params.sortBy;
      query.set('sort', sort);
    }
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AdminWorkspacesResponse>(`/admin/workspaces${qs}`);
  }

  async getAdminWorkspace(id: string): Promise<AdminWorkspaceDetail> {
    return this.request<AdminWorkspaceDetail>(`/admin/workspaces/${encodeURIComponent(id)}`);
  }

  async updateAdminWorkspaceStatus(
    id: string,
    status: WorkspaceStatus
  ): Promise<{ success: boolean; workspace: any }> {
    return this.request<{ success: boolean; workspace: any }>(
      `/admin/workspaces/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  }

  async updateAdminWorkspacePlan(
    id: string,
    planTier: PlanTier,
    customAiQuotaDaily?: number,
    customAiQuotaMonthly?: number
  ): Promise<{ success: boolean; workspace: any }> {
    return this.request<{ success: boolean; workspace: any }>(
      `/admin/workspaces/${encodeURIComponent(id)}/plan`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          planTier,
          customAiQuotaDaily,
          customAiQuotaMonthly,
        }),
      }
    );
  }

  async getAdminAiUsage(): Promise<AdminAiUsageResponse> {
    return this.request<AdminAiUsageResponse>('/admin/ai-usage');
  }

  async getAdminAutomationsUsage(): Promise<AdminAutomationsUsageResponse> {
    return this.request<AdminAutomationsUsageResponse>('/admin/automations-usage');
  }

  async getAdminAuditLogs(params?: {
    page?: number;
    limit?: number;
    action?: string;
    actor?: string;
    targetType?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<AdminAuditLogsResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.action && params.action !== 'all') query.set('action', params.action);
    if (params?.actor) query.set('actor', params.actor);
    if (params?.targetType && params.targetType !== 'all') query.set('targetType', params.targetType);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AdminAuditLogsResponse>(`/admin/audit-logs${qs}`);
  }

  async getAdminSystemHealth(): Promise<AdminSystemHealthResponse> {
    return this.request<AdminSystemHealthResponse>('/admin/system-health');
  }

  async toggleAdminAiKillswitch(
    enabled: boolean,
    reason: string
  ): Promise<AdminAiKillswitchResponse> {
    return this.request<AdminAiKillswitchResponse>('/admin/ai/killswitch', {
      method: 'POST',
      body: JSON.stringify({ enabled, reason }),
    });
  }

  async getAdminAiSafety(): Promise<AdminAiSafetyResponse> {
    return this.request<AdminAiSafetyResponse>('/admin/ai/safety');
  }

  async updateAdminAiSafetyConfig(
    updates: Partial<AIAbuseConfig> & { customGlobalCap?: number | null }
  ): Promise<AdminAiSafetyConfigUpdateResponse> {
    return this.request<AdminAiSafetyConfigUpdateResponse>('/admin/ai/safety/config', {
      method: 'POST',
      body: JSON.stringify(updates),
    });
  }

  async clearAdminAiSafetyRestrictions(): Promise<AdminAiSafetyActionResponse> {
    return this.request<AdminAiSafetyActionResponse>('/admin/ai/safety/clear-restrictions', {
      method: 'POST',
    });
  }

  async resetAdminAiSafetyGlobalCap(): Promise<AdminAiSafetyActionResponse> {
    return this.request<AdminAiSafetyActionResponse>('/admin/ai/safety/reset-global-cap', {
      method: 'POST',
    });
  }

  // ============================================================================
  // Phase 9E: Super Admin Platform Panel APIs
  // ============================================================================

  async getAdminWebsites(params?: {
    page?: number;
    limit?: number;
    search?: string;
    workspaceId?: string;
    status?: string;
    includeTestData?: boolean;
  }): Promise<AdminWebsitesResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.workspaceId && params.workspaceId !== 'all') query.set('workspaceId', params.workspaceId);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.includeTestData) query.set('includeTestData', 'true');
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AdminWebsitesResponse>(`/admin/websites${qs}`);
  }

  async getAdminConversationsMetrics(includeTestData?: boolean): Promise<AdminConversationsMetricsResponse> {
    const qs = includeTestData ? '?includeTestData=true' : '';
    return this.request<AdminConversationsMetricsResponse>(`/admin/conversations${qs}`);
  }

  async getAdminVisitorsMetrics(includeTestData?: boolean): Promise<AdminVisitorsMetricsResponse> {
    const qs = includeTestData ? '?includeTestData=true' : '';
    return this.request<AdminVisitorsMetricsResponse>(`/admin/visitors${qs}`);
  }

  async getAdminLeadsMetrics(includeTestData?: boolean): Promise<AdminLeadsMetricsResponse> {
    const qs = includeTestData ? '?includeTestData=true' : '';
    return this.request<AdminLeadsMetricsResponse>(`/admin/leads${qs}`);
  }

  async getAdminPlatformSettings(): Promise<AdminPlatformSettingsResponse> {
    return this.request<AdminPlatformSettingsResponse>('/admin/settings');
  }

  async updateAdminPlatformSettings(settings: Partial<PlatformSettings>): Promise<AdminPlatformSettingsResponse> {
    return this.request<AdminPlatformSettingsResponse>('/admin/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  }

  async inspectAdminConversation(conversationId: string, reason: string): Promise<AdminInspectConversationResponse> {
    return this.request<AdminInspectConversationResponse>('/admin/support/inspect-conversation', {
      method: 'POST',
      body: JSON.stringify({ conversationId, reason }),
    });
  }

  // ==========================================
  // PHASE 10D: EMAIL NOTIFICATION & TRANSCRIPT APIS
  // ==========================================

  async getEmailConfig(): Promise<{ success: boolean; config: WorkspaceEmailConfig }> {
    return this.request<{ success: boolean; config: WorkspaceEmailConfig }>('/email/config');
  }

  async updateEmailConfig(config: Partial<WorkspaceEmailConfig>): Promise<{ success: boolean; config: WorkspaceEmailConfig }> {
    return this.request<{ success: boolean; config: WorkspaceEmailConfig }>('/email/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  }

  async testEmailConnection(): Promise<{ success: boolean; message?: string; error?: string }> {
    return this.request<{ success: boolean; message?: string; error?: string }>('/email/test-connection', {
      method: 'POST',
    });
  }

  async sendTestEmail(recipientEmail: string): Promise<{ success: boolean; message?: string; error?: string; logId?: string }> {
    return this.request<{ success: boolean; message?: string; error?: string; logId?: string }>('/email/test', {
      method: 'POST',
      body: JSON.stringify({ recipientEmail }),
    });
  }

  async getEmailRecipients(): Promise<{ success: boolean; recipients: CustomEmailRecipient[] }> {
    return this.request<{ success: boolean; recipients: CustomEmailRecipient[] }>('/email/recipients');
  }

  async addEmailRecipient(recipient: { email: string; displayName?: string; enabled?: boolean }): Promise<{ success: boolean; recipient: CustomEmailRecipient }> {
    return this.request<{ success: boolean; recipient: CustomEmailRecipient }>('/email/recipients', {
      method: 'POST',
      body: JSON.stringify(recipient),
    });
  }

  async updateEmailRecipient(id: string, updates: Partial<CustomEmailRecipient>): Promise<{ success: boolean; recipient: CustomEmailRecipient }> {
    return this.request<{ success: boolean; recipient: CustomEmailRecipient }>(`/email/recipients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteEmailRecipient(id: string): Promise<{ success: boolean; deleted: boolean }> {
    return this.request<{ success: boolean; deleted: boolean }>(`/email/recipients/${id}`, {
      method: 'DELETE',
    });
  }

  async getNotificationEvents(): Promise<{ success: boolean; events: NotificationEventConfig[] }> {
    return this.request<{ success: boolean; events: NotificationEventConfig[] }>('/email/events');
  }

  async updateNotificationEvent(eventType: NotificationEventType, updates: Partial<NotificationEventConfig>): Promise<{ success: boolean; event: NotificationEventConfig }> {
    return this.request<{ success: boolean; event: NotificationEventConfig }>(`/email/events/${eventType}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async getEmailTemplates(): Promise<{ success: boolean; templates: EmailTemplate[] }> {
    return this.request<{ success: boolean; templates: EmailTemplate[] }>('/email/templates');
  }

  async getEmailTemplate(eventType: string): Promise<{ success: boolean; template: EmailTemplate }> {
    return this.request<{ success: boolean; template: EmailTemplate }>(`/email/templates/${eventType}`);
  }

  async updateEmailTemplate(eventType: string, updates: Partial<EmailTemplate>): Promise<{ success: boolean; template: EmailTemplate }> {
    return this.request<{ success: boolean; template: EmailTemplate }>(`/email/templates/${eventType}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async resetEmailTemplate(eventType: string): Promise<{ success: boolean; template: EmailTemplate }> {
    return this.request<{ success: boolean; template: EmailTemplate }>(`/email/templates/${eventType}/reset`, {
      method: 'POST',
    });
  }

  async getTranscriptSettings(): Promise<{ success: boolean; settings: TranscriptSettings }> {
    return this.request<{ success: boolean; settings: TranscriptSettings }>('/email/transcript-settings');
  }

  async updateTranscriptSettings(settings: Partial<TranscriptSettings>): Promise<{ success: boolean; settings: TranscriptSettings }> {
    return this.request<{ success: boolean; settings: TranscriptSettings }>('/email/transcript-settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  async getEmailDeliveryLogs(filters?: { eventType?: string; recipient?: string; status?: string; startDate?: string; endDate?: string }): Promise<{ success: boolean; logs: EmailDeliveryLog[] }> {
    const query = new URLSearchParams();
    if (filters?.eventType && filters.eventType !== 'all') query.set('eventType', filters.eventType);
    if (filters?.recipient) query.set('recipient', filters.recipient);
    if (filters?.status && filters.status !== 'all') query.set('status', filters.status);
    if (filters?.startDate) query.set('startDate', filters.startDate);
    if (filters?.endDate) query.set('endDate', filters.endDate);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<{ success: boolean; logs: EmailDeliveryLog[] }>(`/email/logs${qs}`);
  }

  async triggerDailySummary(recipientEmail?: string): Promise<{ success: boolean; queuedCount: number }> {
    return this.request<{ success: boolean; queuedCount: number }>('/email/daily-summary/trigger', {
      method: 'POST',
      body: JSON.stringify({ recipientEmail }),
    });
  }

  async requestVisitorTranscript(params: { conversationId: string; visitorId: string; email: string }): Promise<{ success: boolean; message?: string; error?: string }> {
    return this.request<{ success: boolean; message?: string; error?: string }>('/widget/transcript/request', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // ============================================================================
  // PHASE 10E: AI COPILOT & CONVERSATION INTELLIGENCE
  // ============================================================================

  async invokeCopilot(
    conversationId: string,
    action: string,
    options?: { forceRefresh?: boolean; query?: string }
  ): Promise<any> {
    return this.request<any>(`/conversations/${conversationId}/ai/copilot`, {
      method: 'POST',
      body: JSON.stringify({ action, ...options }),
    });
  }

  async getConversationSummary(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; summary: ConversationSummaryResult; fromCache: boolean; model: string }> {
    return this.request<{ success: boolean; summary: ConversationSummaryResult; fromCache: boolean; model: string }>(
      `/conversations/${conversationId}/ai/summary`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getAiSuggestedReply(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; suggestion: SuggestedReplyResult; fromCache: boolean; model: string }> {
    return this.request<{ success: boolean; suggestion: SuggestedReplyResult; fromCache: boolean; model: string }>(
      `/conversations/${conversationId}/ai/suggest-reply`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationIntent(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: IntentIntelligenceResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: IntentIntelligenceResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/intent`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationSentiment(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: SentimentIntelligenceResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: SentimentIntelligenceResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/sentiment`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationNextAction(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: NextActionResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: NextActionResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/next-action`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationHandoffBrief(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: HandoffBriefResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: HandoffBriefResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/handoff-brief`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationResolution(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: ResolutionDetectionResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: ResolutionDetectionResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/resolution`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getConversationQuality(
    conversationId: string,
    forceRefresh = false
  ): Promise<{ success: boolean; result: ConversationQualityResult; fromCache: boolean }> {
    return this.request<{ success: boolean; result: ConversationQualityResult; fromCache: boolean }>(
      `/conversations/${conversationId}/ai/quality`,
      {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      }
    );
  }

  async getWorkspaceKnowledgeGaps(filters?: { status?: string; conversationId?: string }): Promise<{ success: boolean; gaps: KnowledgeGap[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.conversationId) params.set('conversationId', filters.conversationId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<{ success: boolean; gaps: KnowledgeGap[] }>(`/knowledge-gaps${qs}`);
  }

  async createKnowledgeGap(gap: {
    question: string;
    conversationId?: string;
    relatedIntent?: string;
    notes?: string;
  }): Promise<{ success: boolean; gap: KnowledgeGap }> {
    return this.request<{ success: boolean; gap: KnowledgeGap }>('/knowledge-gaps', {
      method: 'POST',
      body: JSON.stringify(gap),
    });
  }

  async updateKnowledgeGap(id: string, updates: { status?: KnowledgeGapStatus; notes?: string }): Promise<{ success: boolean; gap: KnowledgeGap }> {
    return this.request<{ success: boolean; gap: KnowledgeGap }>(`/knowledge-gaps/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteKnowledgeGap(id: string): Promise<{ success: boolean; deleted: boolean }> {
    return this.request<{ success: boolean; deleted: boolean }>(`/knowledge-gaps/${id}`, {
      method: 'DELETE',
    });
  }

  async getAIIntelligenceAnalytics(): Promise<{
    success: boolean;
    totalAnalyses: number;
    operationsBreakdown: Record<string, number>;
    knowledgeGapsCount: number;
    newGapsCount: number;
  }> {
    return this.request<{
      success: boolean;
      totalAnalyses: number;
      operationsBreakdown: Record<string, number>;
      knowledgeGapsCount: number;
      newGapsCount: number;
    }>('/ai-intelligence/analytics');
  }
}

export const api = new ApiService();
