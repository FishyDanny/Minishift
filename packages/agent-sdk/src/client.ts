import axios, { AxiosInstance, AxiosError } from 'axios';
import type { ApiErrorBody, MinishiftClientOptions } from './types';
import { MinishiftApiError } from './types';
import { AuthResource } from './resources/auth';
import { ShiftsResource } from './resources/shifts';
import { RostersResource } from './resources/rosters';
import { AvailabilitiesResource } from './resources/availabilities';
import { BidsResource } from './resources/bids';
import { TemplatesResource } from './resources/templates';
import { SchedulerResource } from './resources/scheduler';
import { BillingResource } from './resources/billing';
import { HrResource } from './resources/hr';
import { MonitorResource } from './resources/monitor';
import { UsersResource } from './resources/users';
import { ApiKeysResource } from './resources/api-keys';

export class MinishiftClient {
  readonly http: AxiosInstance;
  private _baseUrl: string;

  private _auth?: AuthResource;
  private _shifts?: ShiftsResource;
  private _rosters?: RostersResource;
  private _availabilities?: AvailabilitiesResource;
  private _bids?: BidsResource;
  private _templates?: TemplatesResource;
  private _scheduler?: SchedulerResource;
  private _billing?: BillingResource;
  private _hr?: HrResource;
  private _monitor?: MonitorResource;
  private _users?: UsersResource;
  private _apiKeys?: ApiKeysResource;

  constructor(options: MinishiftClientOptions) {
    this._baseUrl = options.baseUrl.replace(/\/$/, '');
    this.http = axios.create({
      baseURL: this._baseUrl,
      timeout: options.timeout ?? 30000,
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    // A real Error, so callers that show `error.message` (the MCP server does,
    // and renders anything else as "[object Object]") show the API's own
    // explanation. The body rides along on `details`.
    this.http.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiErrorBody>) => {
        const status = error.response?.status ?? 0;
        const body = error.response?.data;
        const message =
          body?.error ?? body?.message ?? error.message ?? 'Unknown error';
        throw new MinishiftApiError(message, status, String(status), body);
      },
    );
  }

  /** Auth operations: login, register, profile, invite codes */
  get auth(): AuthResource {
    if (!this._auth) this._auth = new AuthResource(this);
    return this._auth;
  }

  /** Shift operations: CRUD, trading, assignment */
  get shifts(): ShiftsResource {
    if (!this._shifts) this._shifts = new ShiftsResource(this);
    return this._shifts;
  }

  /** Roster operations: CRUD (Manager/Admin) */
  get rosters(): RostersResource {
    if (!this._rosters) this._rosters = new RostersResource(this);
    return this._rosters;
  }

  /** Availability operations: CRUD, month view */
  get availabilities(): AvailabilitiesResource {
    if (!this._availabilities)
      this._availabilities = new AvailabilitiesResource(this);
    return this._availabilities;
  }

  /** Bid operations: available shifts, place/withdraw bids */
  get bids(): BidsResource {
    if (!this._bids) this._bids = new BidsResource(this);
    return this._bids;
  }

  /** Template operations: CRUD, publish (Manager/Admin) */
  get templates(): TemplatesResource {
    if (!this._templates) this._templates = new TemplatesResource(this);
    return this._templates;
  }

  /** Scheduler operations: auto-generate schedule (Manager/Admin) */
  get scheduler(): SchedulerResource {
    if (!this._scheduler) this._scheduler = new SchedulerResource(this);
    return this._scheduler;
  }

  /** Billing operations: subscription, checkout, portal */
  get billing(): BillingResource {
    if (!this._billing) this._billing = new BillingResource(this);
    return this._billing;
  }

  /** HR operations: policies, onboarding, offboarding, profiles */
  get hr(): HrResource {
    if (!this._hr) this._hr = new HrResource(this);
    return this._hr;
  }

  /** Monitor operations: dashboard, activity, blocklist, self-service */
  get monitor(): MonitorResource {
    if (!this._monitor) this._monitor = new MonitorResource(this);
    return this._monitor;
  }

  /** User operations: employee listing, role changes */
  get users(): UsersResource {
    if (!this._users) this._users = new UsersResource(this);
    return this._users;
  }

  /** API key management (Admin only, session auth — not usable with API key auth) */
  get apiKeys(): ApiKeysResource {
    if (!this._apiKeys) this._apiKeys = new ApiKeysResource(this);
    return this._apiKeys;
  }
}
