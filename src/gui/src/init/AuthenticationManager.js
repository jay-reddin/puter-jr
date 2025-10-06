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

import UIWindowLogin from '../UI/UIWindowLogin.js';
import UIWindowSignup from '../UI/UIWindowSignup.js';
import UIWindowLoginInProgress from '../UI/UIWindowLoginInProgress.js';
import UIWindowEmailConfirmationRequired from '../UI/UIWindowEmailConfirmationRequired.js';
import UIWindowSessionList from '../UI/UIWindowSessionList.js';
import UIWindowSaveAccount from '../UI/UIWindowSaveAccount.js';
import UIAlert from '../UI/UIAlert.js';

/**
 * Authentication Manager for GUI
 * Handles all authentication-related operations
 */
export class AuthenticationManager {
    constructor() {
        this.whoami = null;
        this.picked_a_user_for_sdk_login = false;
    }

    /**
     * Check if user is authenticated
     * @returns {boolean} Authentication status
     */
    isAuthenticated() {
        return window.is_auth();
    }

    /**
     * Handle authentication with auth token from URL
     * @param {string} authToken - Authentication token
     * @returns {Promise<Object|null>} User data or null
     */
    async handleAuthToken(authToken) {
        puter.setAuthToken(authToken);

        try {
            this.whoami = await puter.os.user({ query: 'icon_size=64' });
        } catch (e) {
            if (e.status === 401) {
                window.logout();
                return null;
            }
            throw e;
        }

        if (this.whoami) {
            if (this.whoami.requires_email_confirmation) {
                await this.handleEmailConfirmation();
            }
            
            window.first_visit_ever = false;
            UIWindowLoginInProgress({ user_info: this.whoami });
            window.update_auth_data(authToken, this.whoami);
        }

        return this.whoami;
    }

    /**
     * Handle email confirmation requirement
     * @returns {Promise<boolean>} Confirmation status
     */
    async handleEmailConfirmation() {
        let is_verified;
        do {
            is_verified = await UIWindowEmailConfirmationRequired({
                stay_on_top: true,
                has_head: false
            });
        } while (!is_verified);
        
        return is_verified;
    }

    /**
     * Handle authentication for embedded popup scenarios
     * @param {string} openerOrigin - Origin of the opener window
     * @returns {Promise<boolean>} Authentication success
     */
    async handleEmbeddedAuth(openerOrigin) {
        if (window.embedded_in_popup && openerOrigin) {
            let response = await window.checkUserSiteRelationship(openerOrigin);
            window.userAppToken = response.token;

            if (!this.picked_a_user_for_sdk_login && 
                window.logged_in_users.length > 1 && 
                (!window.userAppToken || window.url_query_params.get('request_auth'))) {
                
                this.picked_a_user_for_sdk_login = await UIWindowSessionList({
                    reload_on_success: false,
                    draggable_body: false,
                    has_head: false,
                    cover_page: true,
                });
            }
        }

        return this.picked_a_user_for_sdk_login;
    }

    /**
     * Handle unauthenticated user scenarios
     * @returns {Promise<void>}
     */
    async handleUnauthenticatedUser() {
        if (window.logged_in_users.length > 0) {
            UIWindowSessionList();
        } else {
            const resp = await fetch(window.gui_origin + '/whoarewe');
            const whoarewe = await resp.json();
            await UIWindowLogin({
                reload_on_success: true,
                send_confirmation_code: false,
                show_signup_button: (!whoarewe.disable_user_signup),
                window_options: {
                    has_head: false
                }
            });
        }
    }

    /**
     * Handle first-time user creation with Turnstile challenge
     * @returns {Promise<void>}
     */
    async handleFirstTimeUser() {
        let referrer;
        try {
            referrer = new URL(window.location.href).pathname;
        } catch (e) {
            console.log(e);
        }

        referrer = window.openerOrigin ?? referrer;
        window.referrerStr = referrer;

        if (window.url_query_params.has('ref')) {
            if (!referrer) referrer = '/';
            referrer += '?ref=' + html_encode(window.url_query_params.get('ref'));
        }

        let headers = {};
        if (window.custom_headers) {
            headers = window.custom_headers;
        }

        const createTempUser = (turnstileToken) => {
            return this.createTempUserWithToken(referrer, headers, turnstileToken);
        };

        // Check if Turnstile is enabled and show challenge
        if (window.gui_params?.turnstileSiteKey) {
            window.showTurnstileChallenge({
                onSuccess: createTempUser,
                onError: (error) => {
                    console.error('Turnstile verification failed:', error);
                    UIAlert({
                        message: 'Security verification failed. Please refresh the page and try again.',
                    });
                }
            });
        } else {
            // No Turnstile configured, proceed without challenge
            createTempUser();
        }
    }

    /**
     * Create temporary user with Turnstile token
     * @param {string} referrer - Referrer URL
     * @param {Object} headers - Request headers
     * @param {string} turnstileToken - Turnstile verification token
     * @returns {Promise<void>}
     */
    async createTempUserWithToken(referrer, headers, turnstileToken) {
        const spinner_init_ts = Date.now();
        if (window.embedded_in_popup) {
            puter.ui.showSpinner('<span style="-webkit-font-smoothing: antialiased;">Setting up your <a href="https://puter.com" target="_blank">Puter.com</a> account for secure AI and Cloud features</span>');
        }

        const requestData = {
            referrer: referrer,
            referral_code: window.referral_code,
            is_temp: true,
        };

        // Add Turnstile token if available
        if (turnstileToken) {
            requestData['cf-turnstile-response'] = turnstileToken;
        }

        try {
            const response = await fetch(window.gui_origin + "/signup", {
                method: 'POST',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData),
            });

            const data = await response.json();
            
            setTimeout(() => {
                $('.captcha-modal').fadeOut(200, function() {
                    $(this).remove();

                    if (window.embedded_in_popup) {
                        let spinner_duration = (Date.now() - spinner_init_ts);
                        setTimeout(() => {
                            window.update_auth_data(data.token, data.user);
                            document.dispatchEvent(new Event("login", { bubbles: true }));
                            puter.ui.hideSpinner();
                        }, spinner_duration > 2000 ? 10 : 2000 - spinner_duration);
                    } else {
                        window.update_auth_data(data.token, data.user);
                        document.dispatchEvent(new Event("login", { bubbles: true }));
                    }
                });
            }, (Date.now() - window.turnstile_success_ts) > 2000 ? 10 : 2000 - (Date.now() - window.turnstile_success_ts));
        } catch (err) {
            UIAlert({
                message: html_encode(err.responseText),
            });
        }
    }

    /**
     * Handle bad session logout
     * @returns {Promise<void>}
     */
    async handleBadSessionLogout() {
        try {
            await UIAlert({
                message: 'Your session is invalid. You will be logged out.'
            });
            localStorage.clear();
            window.location.reload();
        } catch (e) {
            await UIAlert({
                message: 'Session is invalid and logout failed; ' +
                    'please clear local storage manually.'
            });
        }
    }
}