/**
 * Copyright (C) 2024-present Puter Technologies Inc.
 *
 * This file is part of Puter.
 *
 * Puter is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { ThemeService } from '../services/ThemeService.js';
import { BroadcastService } from '../services/BroadcastService.js';
import { ProcessService } from '../services/ProcessService.js';
import { LocaleService } from '../services/LocaleService.js';
import { SettingsService } from '../services/SettingsService.js';
import { AntiCSRFService } from '../services/AntiCSRFService.js';
import { IPCService } from '../services/IPCService.js';
import { ExecService } from '../services/ExecService.js';
import { DebugService } from '../services/DebugService.js';
import { LaunchOnInitService } from '../services/LaunchOnInitService.js';
import UIComponentWindow from '../UI/UIComponentWindow.js';

/**
 * Service Manager for GUI initialization
 * Handles service registration and lifecycle management
 */
export class ServiceManager {
    constructor() {
        this.services_l_ = [];
        this.services_m_ = {};
        this.service_script_deferred = { services: [], on_ready: [] };
    }

    /**
     * Initialize the global services object
     */
    initializeGlobalServices() {
        globalThis.services = {
            get: (name) => this.services_m_[name],
            emit: (id, args) => {
                for (const [_, instance] of this.services_l_) {
                    instance.__on(id, args ?? []);
                }
            }
        };
    }

    /**
     * Register a service with the service manager
     * @param {string} name - Service name
     * @param {Object} instance - Service instance
     */
    register(name, instance) {
        this.services_l_.push([name, instance]);
        this.services_m_[name] = instance;
    }

    /**
     * Setup service script API for backend integration
     */
    setupServiceScriptAPI() {
        const service_script_api = {
            register: (...a) => this.service_script_deferred.services.push(a),
            on_ready: fn => this.service_script_deferred.on_ready.push(fn),
            def: globalThis.def,
            use: globalThis.use,
        };
        globalThis.service_script_api_promise.resolve(service_script_api);
    }

    /**
     * Register builtin services
     */
    registerBuiltinServices() {
        this.register('ipc', new IPCService());
        this.register('exec', new ExecService());
        this.register('debug', new DebugService());
        this.register('broadcast', new BroadcastService());
        this.register('theme', new ThemeService());
        this.register('process', new ProcessService());
        this.register('locale', new LocaleService());
        this.register('settings', new SettingsService());
        this.register('anti-csrf', new AntiCSRFService());
        this.register('__launch-on-init', new LaunchOnInitService());
    }

    /**
     * Register service script services
     */
    registerServiceScriptServices() {
        for (const [name, script] of this.service_script_deferred.services) {
            this.register(name, script);
        }
    }

    /**
     * Initialize all services
     * @param {Object} options - Initialization options
     */
    async initializeServices(options) {
        // Register UI components
        globalThis.def(UIComponentWindow, 'ui.UIComponentWindow');

        // Setup service script API
        this.setupServiceScriptAPI();

        // Register builtin services
        this.registerBuiltinServices();

        // Register service script services
        this.registerServiceScriptServices();

        // Initialize all services
        for (const [_, instance] of this.services_l_) {
            await instance.construct({
                gui_params: options,
            });
        }

        for (const [_, instance] of this.services_l_) {
            await instance.init({
                services: globalThis.services,
            });
        }

        // Run service script ready callbacks
        for (const fn of this.service_script_deferred.on_ready) {
            await fn();
        }
    }
}