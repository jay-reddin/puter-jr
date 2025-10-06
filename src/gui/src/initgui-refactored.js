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

import UIDesktop from './UI/UIDesktop.js';
import UIWindow from './UI/UIWindow.js';
import UIAlert from './UI/UIAlert.js';
import UIWindowLogin from './UI/UIWindowLogin.js';
import UIWindowSignup from './UI/UIWindowSignup.js';
import path from "./lib/path.js";
import UIWindowSaveAccount from './UI/UIWindowSaveAccount.js';
import UIWindowNewPassword from './UI/UIWindowNewPassword.js';
import UIWindowLoginInProgress from './UI/UIWindowLoginInProgress.js';
import UIWindowEmailConfirmationRequired from './UI/UIWindowEmailConfirmationRequired.js';
import UIWindowSessionList from './UI/UIWindowSessionList.js';
import UIWindowRequestPermission from './UI/UIWindowRequestPermission.js';
import UIWindowChangeUsername from './UI/UIWindowChangeUsername.js';
import update_last_touch_coordinates from './helpers/update_last_touch_coordinates.js';
import update_title_based_on_uploads from './helpers/update_title_based_on_uploads.js';
import { ThemeService } from './services/ThemeService.js';
import { BroadcastService } from './services/BroadcastService.js';
import { ProcessService } from './services/ProcessService.js';
import { PROCESS_RUNNING } from './definitions.js';
import { LocaleService } from './services/LocaleService.js';
import { SettingsService } from './services/SettingsService.js';
import UIComponentWindow from './UI/UIComponentWindow.js';
import update_mouse_position from './helpers/update_mouse_position.js';
import { LaunchOnInitService } from './services/LaunchOnInitService.js';
import item_icon from './helpers/item_icon.js';
import { AntiCSRFService } from './services/AntiCSRFService.js';
import { IPCService } from './services/IPCService.js';
import { ExecService } from './services/ExecService.js';
import { DebugService } from './services/DebugService.js';
import { privacy_aware_path } from './util/desktop.js';

// Import refactored modules
import { ServiceManager } from './init/ServiceManager.js';
import { AuthenticationManager } from './init/AuthenticationManager.js';
import { DeviceManager } from './init/DeviceManager.js';
import { ActionHandler } from './init/ActionHandler.js';

/**
 * Main GUI initialization function
 * Refactored to use modular approach for better maintainability
 */
window.initgui = async function(options) {
    const url = new URL(window.location).href;
    window.url = url;
    window.url_query_params = new URLSearchParams(window.location.search);

    // Initialize managers
    const serviceManager = new ServiceManager();
    const authManager = new AuthenticationManager();
    const deviceManager = new DeviceManager();
    const actionHandler = new ActionHandler();

    try {
        // Initialize device detection and responsive behavior
        deviceManager.initialize(options);

        // Launch services
        await serviceManager.initializeGlobalServices();
        await serviceManager.initializeServices(options);

        // Set init process status
        const svc_process = globalThis.services.get('process');
        svc_process.get_init().chstatus(PROCESS_RUNNING);

        // Initialize action handling
        actionHandler.initialize();

        // Handle authentication
        await handleAuthentication(authManager, actionHandler);

        // Setup event listeners
        setupEventListeners();

        // Handle desktop loading
        await handleDesktopLoading(deviceManager);

        // Handle unauthenticated scenarios
        await handleUnauthenticatedScenarios(authManager, deviceManager);

        // Setup navigation warning
        setupNavigationWarning();

        // Setup login event handler
        setupLoginEventHandler(deviceManager);

        // Setup logout event handler
        setupLogoutEventHandler();

        // Setup system logout event
        setupSystemLogoutEvent();

        // Setup desktop background
        if (!deviceManager.isFullPageMode() && !deviceManager.isEmbeddedMode()) {
            window.refresh_desktop_background();
        }

    } catch (error) {
        console.error('Error during GUI initialization:', error);
        await UIAlert({
            message: 'An error occurred during initialization. Please refresh the page.'
        });
    }
};

/**
 * Handle authentication flow
 * @param {AuthenticationManager} authManager - Authentication manager instance
 * @param {ActionHandler} actionHandler - Action handler instance
 */
async function handleAuthentication(authManager, actionHandler) {
    // Update SDK if auth_token is different
    if (window.auth_token && puter.authToken !== window.auth_token) {
        puter.setAuthToken(window.auth_token);
    }
    
    // Update SDK if api_origin is different
    if (window.api_origin && puter.APIOrigin !== window.api_origin) {
        puter.setAPIOrigin(window.api_origin);
    }

    // Print version information
    try {
        const res = await puter.os.version();
        const deployed_date = new Date(res.deploy_timestamp);
        console.log(`Your Puter information:\n• Version: ${res.version}\n• Server: ${res.location}\n• Deployed: ${deployed_date}`);
    } catch (error) {
        console.error("Failed to fetch server info:", error);
    }

    // Handle auth token from URL
    if (window.url_query_params.has('auth_token')) {
        const query_param_auth_token = window.url_query_params.get('auth_token');
        await authManager.handleAuthToken(query_param_auth_token);
        window.history.pushState(null, document.title, '/');
    }

    // Handle authenticated user
    if (authManager.isAuthenticated()) {
        if (!authManager.whoami) {
            try {
                authManager.whoami = await puter.os.user({ query: 'icon_size=64' });
            } catch (e) {
                if (e.status === 401) {
                    await authManager.handleBadSessionLogout();
                    return;
                }
                throw e;
            }
        }

        if (authManager.whoami) {
            if (authManager.whoami.requires_email_confirmation) {
                await authManager.handleEmailConfirmation();
            }
            window.update_auth_data(authManager.whoami.token || window.auth_token, authManager.whoami);
        }
    }

    // Handle embedded popup authentication
    if (window.embedded_in_popup) {
        await authManager.handleEmbeddedAuth(window.openerOrigin);
    }

    // Handle actions
    await actionHandler.handleActions();
    await actionHandler.handleEmbeddedPopupActions(window.openerOrigin);
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // jQuery passive event listeners for better performance
    if (jQuery) {
        setupPassiveEventListeners();
    }

    // Document click handlers
    setupDocumentClickHandlers();

    // Window activation handlers
    setupWindowActivationHandlers();

    // Long hover handlers
    setupLongHoverHandlers();

    // Visibility change handler
    setupVisibilityChangeHandler();

    // Window resize handler
    setupWindowResizeHandler();

    // Context menu handlers
    setupContextMenuHandlers();

    // System logout event handler
    setupSystemLogoutEventHandler();
}

/**
 * Setup passive event listeners for better performance
 */
function setupPassiveEventListeners() {
    jQuery.event.special.touchstart = {
        setup: function(_, ns, handle) {
            this.addEventListener("touchstart", handle, { passive: !ns.includes("noPreventDefault") });
        }
    };
    jQuery.event.special.touchmove = {
        setup: function(_, ns, handle) {
            this.addEventListener("touchmove", handle, { passive: !ns.includes("noPreventDefault") });
        }
    };
    jQuery.event.special.wheel = {
        setup: function(_, ns, handle) {
            this.addEventListener("wheel", handle, { passive: true });
        }
    };
    jQuery.event.special.mousewheel = {
        setup: function(_, ns, handle) {
            this.addEventListener("mousewheel", handle, { passive: true });
        }
    };
}

/**
 * Setup document click handlers
 */
function setupDocumentClickHandlers() {
    $(document).bind("mousedown touchstart", function(e) {
        update_last_touch_coordinates(e);

        // Dismiss touchstart on regular devices
        if (e.type === 'touchstart' && !isMobile.phone && !isMobile.tablet) {
            return;
        }

        // Handle item container clicks
        if ($(e.target).hasClass('item-container') && !e.ctrlKey && !e.metaKey) {
            $(e.target).children('.item-selected').removeClass('item-selected');
            window.update_explorer_footer_selected_items_count(e.target);
        }

        // Remove context menus
        if ($(e.target).parents(".context-menu").length === 0) {
            $(".context-menu").fadeOut(200, function() {
                $(this).remove();
            });
        }

        // Close popovers
        if (!$(e.target).hasClass('start-app') &&
            !$(e.target).hasClass('launch-search') &&
            !$(e.target).hasClass('launch-search-clear') &&
            $(e.target).closest('.start-app').length === 0 &&
            !isMobile.phone && !isMobile.tablet &&
            !$(e.target).hasClass('popover') &&
            $(e.target).parents('.popover').length === 0) {

            $(".popover").fadeOut(200, function() {
                $(".popover").remove();
            });
        }

        // Close tooltips
        $('.ui-tooltip').remove();

        // Handle item name editing
        if (!$(e.target).hasClass('item-name-editor')) {
            $(".item-name-editor-active").blur();
        }

        // Update active item container
        updateActiveItemContainer(e.target);

        // Set active element
        window.active_element = e.target;
    });

    // Update mouse position
    $(document).mousemove(function(event) {
        update_mouse_position(event.clientX, event.clientY);
    });
}

/**
 * Update active item container
 * @param {HTMLElement} target - Clicked element
 */
function updateActiveItemContainer(target) {
    if ($(target).hasClass('item-container')) {
        window.active_item_container = target;
    } else {
        let ic = $(target).closest('.item-container');
        if (ic.length > 0) {
            window.active_item_container = ic.get(0);
        } else {
            let pp = $(target).find('.item-container');
            if (pp.length > 0) {
                window.active_item_container = pp.get(0);
            }
        }
    }
}

/**
 * Setup window activation handlers
 */
function setupWindowActivationHandlers() {
    $(document).on('mousedown', function(e) {
        // Skip if taskbar or toolbar clicked
        if ($(e.target).hasClass('taskbar') || $(e.target).closest('.taskbar').length > 0) {
            return;
        }
        if ($(e.target).hasClass('toolbar') || $(e.target).closest('.toolbar').length > 0) {
            return;
        }

        // Skip if close/minimize button clicked
        if (document.elementFromPoint(e.clientX, e.clientY).closest('.window-close-btn, .window-minimize-btn')) {
            return;
        }

        // Activate window if mouse is over it
        if (window.mouseover_window !== undefined) {
            if ($(e.target).hasClass('popover') || $(e.target).parents('.popover').length > 0) {
                return;
            }
            $(window.mouseover_window).focusWindow(e);
        }
    });
}

/**
 * Setup long hover handlers
 */
function setupLongHoverHandlers() {
    $(document).on('mouseenter', '.long-hover', function() {
        let el = this;
        el.long_hover_timeout = setTimeout(() => {
            $(el).trigger('long-hover');
        }, 600);
    });

    $(document).on('mouseleave', '.long-hover', function() {
        clearTimeout(this.long_hover_timeout);
    });
}

/**
 * Setup visibility change handler
 */
function setupVisibilityChangeHandler() {
    document.addEventListener("visibilitychange", (event) => {
        if (document.visibilityState !== "visible") {
            window.doc_title_before_blur = document.title;
            if (!_.isEmpty(window.active_uploads)) {
                update_title_based_on_uploads();
            }
        } else if (window.active_uploads) {
            document.title = window.doc_title_before_blur ?? 'Puter';
        }
    });
}

/**
 * Setup window resize handler
 */
function setupWindowResizeHandler() {
    $(window).on("resize", function() {
        if (window.embedded_in_popup) return;

        const ratio = window.desktop_width / window.innerWidth;
        window.desktop_height = window.innerHeight - window.toolbar_height - window.taskbar_height;
        window.desktop_width = window.innerWidth;

        // Re-center login window
        const top = $(".window-login").position()?.top;
        const width = $(".window-login").width();
        $(".window-login").css({
            left: (window.desktop_width - width) / 2,
            top: top / ratio,
        });

        // Re-center signup window
        const top2 = $(".window-signup").position()?.top;
        const width2 = $(".window-signup").width();
        $(".window-signup").css({
            left: (window.desktop_width - width2) / 2,
            top: top2 / ratio,
        });
    });
}

/**
 * Setup context menu handlers
 */
function setupContextMenuHandlers() {
    $(document).on('contextmenu', '.disable-context-menu', function(e) {
        if ($(e.target).hasClass('disable-context-menu')) {
            e.preventDefault();
            return false;
        }
    });
}

/**
 * Setup system logout event handler
 */
function setupSystemLogoutEventHandler() {
    $(window).on('system-logout-event', function() {
        document.cookie = 'puter=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        const cleanUrl = window.location.origin + window.location.pathname;
        window.location.replace(cleanUrl);
    });
}

/**
 * Handle desktop loading
 * @param {DeviceManager} deviceManager - Device manager instance
 */
async function handleDesktopLoading(deviceManager) {
    if (window.is_auth() && !deviceManager.isEmbeddedMode()) {
        await window.get_auto_arrange_data();
        puter.fs.stat({ path: window.desktop_path, consistency: 'eventual' }).then(desktop_fsentry => {
            UIDesktop({ desktop_fsentry: desktop_fsentry });
        });
    }
}

/**
 * Handle unauthenticated scenarios
 * @param {AuthenticationManager} authManager - Authentication manager instance
 * @param {DeviceManager} deviceManager - Device manager instance
 */
async function handleUnauthenticatedScenarios(authManager, deviceManager) {
    if (!authManager.isAuthenticated() && (!window.first_visit_ever || window.disable_temp_users)) {
        await authManager.handleUnauthenticatedUser();
    } else if (!authManager.isAuthenticated() && window.first_visit_ever && !window.disable_temp_users) {
        await authManager.handleFirstTimeUser();
    }
}

/**
 * Setup navigation warning
 */
function setupNavigationWarning() {
    if (window.feature_flags.prompt_user_when_navigation_away_from_puter) {
        window.onbeforeunload = function() {
            if ($(`.window:not(.window[data-app="explorer"])`).length > 0) {
                return true;
            }
        };
    }
}

/**
 * Setup login event handler
 * @param {DeviceManager} deviceManager - Device manager instance
 */
function setupLoginEventHandler(deviceManager) {
    $(document).on("login", async (e) => {
        // Close all windows
        $('.window').close();

        // Load desktop if not embedded in popup
        if (!deviceManager.isEmbeddedMode()) {
            await window.get_auto_arrange_data();
            puter.fs.stat({ path: window.desktop_path, consistency: 'eventual' }).then(desktop_fsentry => {
                UIDesktop({ desktop_fsentry: desktop_fsentry });
            });
        } else {
            // Handle embedded popup scenarios
            handleEmbeddedPopupLogin();
        }
    });
}

/**
 * Handle embedded popup login
 */
async function handleEmbeddedPopupLogin() {
    const msg_id = window.url_query_params.get('msg_id');
    try {
        const data = await window.getUserAppToken(new URL(window.openerOrigin).origin);
        window.host_app_uid = data.app_uid;
        
        window.opener.postMessage({
            msg: 'puter.token',
            success: true,
            msg_id: msg_id,
            token: data.token,
            username: window.user.username,
            app_uid: data.app_uid,
        }, window.openerOrigin);
        
        if (!action || action === 'sign-in') {
            window.close();
            window.open('', '_self').close();
        }
    } catch (err) {
        window.opener.postMessage({
            msg: 'puter.token',
            msg_id: msg_id,
            success: false,
            token: null,
        }, window.openerOrigin);
        
        window.close();
        window.open('', '_self').close();
    }
}

/**
 * Setup logout event handler
 */
function setupLogoutEventHandler() {
    $(document).on("logout", async function(event) {
        // Handle temp user logout
        if (window.user && window.user.is_temp && !window.user.deleted) {
            const alert_resp = await UIAlert({
                message: `<strong>Save account before logging out!</strong><p>You are using a temporary account and logging out will erase all your data.</p>`,
                buttons: [
                    {
                        label: i18n('save_account'),
                        value: 'save_account',
                        type: 'primary',
                    },
                    {
                        label: i18n('log_out'),
                        value: 'log_out',
                        type: 'danger',
                    },
                    {
                        label: i18n('cancel'),
                    },
                ]
            });

            if (alert_resp === 'save_account') {
                const saved = await UIWindowSaveAccount({
                    send_confirmation_code: false,
                    default_username: window.user.username
                });
                if (saved) window.logout();
            } else if (alert_resp === 'log_out') {
                window.logout();
            } else {
                return;
            }
        }

        // Perform logout
        try {
            const resp = await fetch(`${window.gui_origin}/get-anticsrf-token`);
            const { token } = await resp.json();
            await $.ajax({
                url: window.gui_origin + "/logout",
                type: 'POST',
                async: true,
                contentType: "application/json",
                headers: {
                    "Authorization": "Bearer " + window.auth_token
                },
                data: JSON.stringify({ anti_csrf: token }),
                statusCode: {
                    401: function() {},
                },
            });
        } catch (e) {
            // Ignored
        }

        // Clean up local state
        cleanupLocalState();
    });
}

/**
 * Clean up local state after logout
 */
function cleanupLocalState() {
    // Remove user from logged_in_users array
    for (let i = 0; i < window.logged_in_users.length; i++) {
        if (window.logged_in_users[i].uuid === window.user.uuid) {
            window.logged_in_users.splice(i, 1);
            break;
        }
    }

    // Update localStorage
    localStorage.setItem('logged_in_users', JSON.stringify(window.logged_in_users));

    // Clear user data
    window.user = null;
    localStorage.removeItem('user');
    window.auth_token = null;
    localStorage.removeItem('auth_token');

    // Close all UI elements
    $('.window').close();
    $('.context-menu').remove();
    $('.desktop').remove();
    $('.taskbar').remove();

    // Disable navigation warning
    window.onbeforeunload = null;

    // Redirect to home
    window.location.replace("/");
}

/**
 * Setup system logout event
 */
function setupSystemLogoutEvent() {
    $(window).on('system-logout-event', function() {
        document.cookie = 'puter=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        const cleanUrl = window.location.origin + window.location.pathname;
        window.location.replace(cleanUrl);
    });
}

// Additional utility functions
$(document).on('click', '.generic-close-window-button', function(e) {
    $(this).closest('.window').close();
});

$(document).on('click', function(e) {
    if (!$(e.target).hasClass('window-search') && 
        $(e.target).closest('.window-search').length === 0 && 
        !$(e.target).is('.toolbar-btn.search-btn')) {
        $('.window-search').close();
    }
});

// Initialize privacy-aware path utility
window.privacy_aware_path = privacy_aware_path({ window });