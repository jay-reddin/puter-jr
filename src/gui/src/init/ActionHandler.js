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
import UIWindowNewPassword from '../UI/UIWindowNewPassword.js';
import UIWindowChangeUsername from '../UI/UIWindowChangeUsername.js';
import UIWindowRequestPermission from '../UI/UIWindowRequestPermission.js';
import UIWindowSessionList from '../UI/UIWindowSessionList.js';
import UIAlert from '../UI/UIAlert.js';
import UIWindow from '../UI/UIWindow.js';
import path from '../lib/path.js';
import item_icon from '../helpers/item_icon.js';
import { privacy_aware_path } from '../util/desktop.js';

/**
 * Action Handler for GUI
 * Handles various URL-based actions and special operations
 */
export class ActionHandler {
    constructor() {
        this.action = null;
        this.urlQueryParams = new URLSearchParams(window.location.search);
    }

    /**
     * Initialize action handling
     */
    initialize() {
        this.extractAction();
        this.setupActionHandlers();
    }

    /**
     * Extract action from URL paths
     */
    extractAction() {
        const url_paths = window.location.pathname.split('/').filter(element => element);
        window.url_paths = url_paths;

        if (url_paths[0]?.toLowerCase() === 'action' && url_paths[1]) {
            this.action = url_paths[1].toLowerCase();
        }
    }

    /**
     * Setup action handlers
     */
    setupActionHandlers() {
        // Handle error display
        if (this.urlQueryParams.has('error')) {
            this.handleError();
        }

        // Handle referral code
        if (this.urlQueryParams.has('r')) {
            this.handleReferralCode();
        }

        // Handle share token
        if (this.urlQueryParams.has('share_token')) {
            this.handleShareToken();
        }
    }

    /**
     * Handle error display from URL parameters
     * @returns {Promise<void>}
     */
    async handleError() {
        await UIAlert({
            message: this.urlQueryParams.get('message')
        });
    }

    /**
     * Handle referral code from URL
     */
    handleReferralCode() {
        window.referral_code = this.urlQueryParams.get('r');
        // Remove 'r' from URL
        window.history.pushState(null, document.title, '/');
        // Show referral notice for first-time visitors
        if (window.first_visit_ever) {
            window.show_referral_notice = true;
        }
    }

    /**
     * Handle share token
     * @returns {Promise<void>}
     */
    async handleShareToken() {
        const share_token = this.urlQueryParams.get('share_token');

        try {
            const response = await fetch(`${puter.APIOrigin}/sharelink/check`, {
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${puter.authToken}`,
                },
                body: JSON.stringify({
                    token: share_token,
                }),
                method: "POST",
            });

            const data = await response.json();
            await this.processShareTokenData(data);
        } catch (error) {
            console.error('Error handling share token:', error);
        }
    }

    /**
     * Process share token data
     * @param {Object} data - Share token data
     * @returns {Promise<void>}
     */
    async processShareTokenData(data) {
        // Show register screen if email doesn't match current user
        if (data.email && data.email !== window.user?.email) {
            await UIWindowSignup({
                reload_on_success: true,
                email: data.email,
                send_confirmation_code: false,
                window_options: {
                    has_head: false
                }
            });
        }
        // Show email confirmation screen
        else if (data.email && data.email === window.user.email && !window.user.email_confirmed) {
            await UIWindowEmailConfirmationRequired({
                stay_on_top: true,
                has_head: false
            });
        }

        // Show shared item
        UIWindow({
            path: data.path,
            title: path.basename(data.path),
            icon: await item_icon({ is_dir: data.is_dir, path: data.path }),
            is_dir: data.is_dir,
            app: 'explorer',
        });
    }

    /**
     * Handle specific actions
     * @returns {Promise<boolean>} Whether action was handled
     */
    async handleActions() {
        if (!this.action) return false;

        switch (this.action) {
            case 'request-permission':
                return await this.handleRequestPermission();
            case 'set-new-password':
                return await this.handleSetNewPassword();
            case 'change-username':
                return await this.handleChangeUsername();
            case 'login':
                return await this.handleLogin();
            case 'signup':
                return await this.handleSignup();
            default:
                return false;
        }
    }

    /**
     * Handle request permission action
     * @returns {Promise<boolean>}
     */
    async handleRequestPermission() {
        const app_uid = this.urlQueryParams.get('app_uid');
        const origin = window.openerOrigin ?? this.urlQueryParams.get('origin');
        const permission = this.urlQueryParams.get('permission');

        const granted = await UIWindowRequestPermission({
            app_uid: app_uid,
            origin: origin,
            permission: permission,
        });

        const messageTarget = window.embedded_in_popup ? window.opener : window.parent;
        messageTarget.postMessage({
            msg: "permissionGranted",
            granted: granted,
        }, origin);

        return true;
    }

    /**
     * Handle set new password action
     * @returns {Promise<boolean>}
     */
    async handleSetNewPassword() {
        const user = this.urlQueryParams.get('user');
        const token = this.urlQueryParams.get('token');

        await UIWindowNewPassword({
            user: user,
            token: token,
        });

        return true;
    }

    /**
     * Handle change username action
     * @returns {Promise<boolean>}
     */
    async handleChangeUsername() {
        await UIWindowChangeUsername();
        return true;
    }

    /**
     * Handle login action
     * @returns {Promise<boolean>}
     */
    async handleLogin() {
        await UIWindowLogin();
        return true;
    }

    /**
     * Handle signup action
     * @returns {Promise<boolean>}
     */
    async handleSignup() {
        await UIWindowSignup();
        return true;
    }

    /**
     * Handle embedded popup actions
     * @param {string} openerOrigin - Origin of the opener window
     * @returns {Promise<void>}
     */
    async handleEmbeddedPopupActions(openerOrigin) {
        if (!window.embedded_in_popup || !openerOrigin) return;

        const msg_id = this.urlQueryParams.get('msg_id');
        const app_uid = await window.getAppUIDFromOrigin(openerOrigin);
        window.host_app_uid = app_uid;

        switch (this.action) {
            case 'show-open-file-picker':
                await this.handleOpenFilePicker(msg_id, app_uid);
                break;
            case 'show-directory-picker':
                await this.handleDirectoryPicker(msg_id, app_uid);
                break;
            case 'show-save-file-picker':
                await this.handleSaveFilePicker(msg_id, app_uid);
                break;
        }
    }

    /**
     * Handle open file picker action
     * @param {string} msg_id - Message ID
     * @param {string} app_uid - App UID
     * @returns {Promise<void>}
     */
    async handleOpenFilePicker(msg_id, app_uid) {
        const options = this.urlQueryParams.get('options');
        const parsedOptions = JSON.parse(options ?? '{}');

        UIWindow({
            allowed_file_types: parsedOptions?.accept,
            selectable_body: parsedOptions?.multiple,
            path: '/' + window.user.username + '/Desktop',
            return_to_parent_window: true,
            show_maximize_button: false,
            show_minimize_button: false,
            title: 'Open',
            is_dir: true,
            is_openFileDialog: true,
            is_resizable: false,
            has_head: false,
            cover_page: true,
            iframe_msg_uid: msg_id,
            center: true,
            initiating_app_uuid: app_uid,
            on_close: function() {
                window.opener.postMessage({
                    msg: "fileOpenCanceled",
                    original_msg_id: msg_id,
                }, '*');
            }
        });
    }

    /**
     * Handle directory picker action
     * @param {string} msg_id - Message ID
     * @param {string} app_uid - App UID
     * @returns {Promise<void>}
     */
    async handleDirectoryPicker(msg_id, app_uid) {
        UIWindow({
            path: '/' + window.user.username + '/Desktop',
            return_to_parent_window: true,
            show_maximize_button: false,
            show_minimize_button: false,
            title: 'Open',
            is_dir: true,
            is_directoryPicker: true,
            is_resizable: false,
            has_head: false,
            cover_page: true,
            iframe_msg_uid: msg_id,
            center: true,
            initiating_app_uuid: app_uid,
            on_close: function() {
                window.opener.postMessage({
                    msg: "directoryOpenCanceled",
                    original_msg_id: msg_id,
                }, '*');
            }
        });
    }

    /**
     * Handle save file picker action
     * @param {string} msg_id - Message ID
     * @param {string} app_uid - App UID
     * @returns {Promise<void>}
     */
    async handleSaveFilePicker(msg_id, app_uid) {
        const allowed_file_types = this.urlQueryParams.get('allowed_file_types');

        // Send 'sendMeFileData' event to parent
        window.opener.postMessage({
            msg: 'sendMeFileData',
        }, '*');

        // Listen for 'showSaveFilePickerPopup' event from parent
        window.addEventListener('message', async (event) => {
            if (event.data.msg !== 'showSaveFilePickerPopup') return;

            await this.showSaveFileDialog(msg_id, app_uid, allowed_file_types, event);
        });
    }

    /**
     * Show save file dialog
     * @param {string} msg_id - Message ID
     * @param {string} app_uid - App UID
     * @param {string} allowed_file_types - Allowed file types
     * @param {MessageEvent} event - Message event
     * @returns {Promise<void>}
     */
    async showSaveFileDialog(msg_id, app_uid, allowed_file_types, event) {
        UIWindow({
            allowed_file_types: allowed_file_types,
            path: '/' + window.user.username + '/Desktop',
            return_to_parent_window: true,
            show_maximize_button: false,
            show_minimize_button: false,
            title: 'Save',
            is_dir: true,
            is_saveFileDialog: true,
            is_resizable: false,
            has_head: false,
            cover_page: true,
            iframe_msg_uid: msg_id,
            center: true,
            initiating_app_uuid: app_uid,
            on_close: function() {
                window.opener.postMessage({
                    msg: "fileSaveCanceled",
                    original_msg_id: msg_id,
                }, '*');
            },
            onSaveFileDialogSave: async function(target_path, el_filedialog_window) {
                await this.handleFileSave(target_path, el_filedialog_window, msg_id, app_uid, event);
            }.bind(this)
        });
    }

    /**
     * Handle file save operation
     * @param {string} target_path - Target file path
     * @param {HTMLElement} el_filedialog_window - File dialog window element
     * @param {string} msg_id - Message ID
     * @param {string} app_uid - App UID
     * @param {MessageEvent} event - Message event
     * @returns {Promise<void>}
     */
    async handleFileSave(target_path, el_filedialog_window, msg_id, app_uid, event) {
        $(el_filedialog_window).find('.window-disable-mask, .busy-indicator').show();
        let busy_init_ts = Date.now();

        let overwrite = false;
        let file_to_upload = new File([event.data.content], path.basename(target_path));
        let item_with_same_name_already_exists = true;

        while (item_with_same_name_already_exists) {
            if (overwrite) {
                item_with_same_name_already_exists = false;
            }

            try {
                const res = await puter.fs.write(
                    target_path,
                    file_to_upload,
                    {
                        dedupeName: false,
                        overwrite: overwrite
                    }
                );

                let file_signature = await puter.fs.sign(app_uid, { uid: res.uid, action: 'write' });
                file_signature = file_signature.items;

                item_with_same_name_already_exists = false;
                window.opener.postMessage({
                    msg: "fileSaved",
                    original_msg_id: msg_id,
                    filename: res.name,
                    saved_file: {
                        name: file_signature.fsentry_name,
                        readURL: file_signature.read_url,
                        writeURL: file_signature.write_url,
                        metadataURL: file_signature.metadata_url,
                        type: file_signature.type,
                        uid: file_signature.uid,
                        path: privacy_aware_path(res.path),
                    },
                }, '*');

                window.close();
                window.open('', '_self').close();
            } catch (err) {
                if (err.code === 'item_with_same_name_exists') {
                    const alert_resp = await UIAlert({
                        message: `<strong>${html_encode(err.entry_name)}</strong> already exists.`,
                        buttons: [
                            {
                                label: i18n('replace'),
                                value: 'replace',
                                type: 'primary',
                            },
                            {
                                label: i18n('cancel'),
                                value: 'cancel',
                            },
                        ],
                        parent_uuid: $(el_filedialog_window).attr('data-element_uuid'),
                    });

                    if (alert_resp === 'replace') {
                        overwrite = true;
                    } else if (alert_resp === 'cancel') {
                        $(el_filedialog_window).find('.window-disable-mask, .busy-indicator').hide();
                        return;
                    }
                } else {
                    console.log(err);
                    await UIAlert({
                        message: err.message ?? "Upload failed.",
                        parent_uuid: $(el_filedialog_window).attr('data-element_uuid'),
                    });
                    $(el_filedialog_window).find('.window-disable-mask, .busy-indicator').hide();
                    return;
                }
            }
        }

        // Close dialog after successful save
        let busy_duration = (Date.now() - busy_init_ts);
        if (busy_duration >= window.busy_indicator_hide_delay) {
            $(el_filedialog_window).close();
        } else {
            setTimeout(() => {
                $(el_filedialog_window).close();
            }, Math.abs(window.busy_indicator_hide_delay - busy_duration));
        }
    }
}