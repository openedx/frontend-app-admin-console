import '@testing-library/jest-dom';
import siteConfig from 'site.config';
import {
  addAppConfigs, configureLogging, mergeSiteConfig, MockLoggingService,
} from '@openedx/frontend-base';

// Seed configuration for tests, since initialize() is not called.
mergeSiteConfig(siteConfig);
addAppConfigs();
// Ensures logError/logInfo don't crash on a null `service` when tests
// don't call initializeMockApp themselves.
configureLogging(MockLoggingService, { config: siteConfig });

class ResizeObserver {
  observe() { }

  unobserve() { }

  disconnect() { }
}

global.ResizeObserver = ResizeObserver;

// jsdom has no Fetch API, and a data router builds a Request for each navigation. Only the
// URL, method and abort signal of a navigation are read.
if (typeof global.Request === 'undefined') {
  global.Request = class {
    url: string;

    method: string;

    signal?: AbortSignal;

    constructor(input: string | URL, init: RequestInit = {}) {
      this.url = String(input);
      this.method = init.method ?? 'GET';
      this.signal = init.signal ?? undefined;
    }
  } as unknown as typeof Request;
}

// jsdom does not implement scrollIntoView
window.HTMLElement.prototype.scrollIntoView = jest.fn();
