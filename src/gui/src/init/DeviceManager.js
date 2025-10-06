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

/**
 * Device Manager for GUI
 * Handles device detection and responsive behavior
 */
export class DeviceManager {
    constructor() {
        this.deviceType = null;
        this.isEmbedded = false;
        this.isFullPageMode = false;
    }

    /**
     * Initialize device detection and setup
     * @param {Object} options - Initialization options
     */
    initialize(options) {
        this.detectDeviceType();
        this.setupResponsiveBehavior();
        this.setupMetaTags();
        this.detectEmbeddedMode();
        this.detectFullPageMode();
    }

    /**
     * Detect device type and set appropriate CSS class
     */
    detectDeviceType() {
        if (isMobile.phone) {
            $('body').attr('class', 'device-phone');
            this.deviceType = 'phone';
        } else if (isMobile.tablet) {
            // Smart check for tablets with mouse/trackpad
            if (window.matchMedia && 
                typeof window.matchMedia === 'function' && 
                window.matchMedia('(hover: hover)').matches) {
                // User has mouse/trackpad, give them desktop UI
                $('body').attr('class', 'device-desktop');
                this.deviceType = 'desktop';
            } else {
                // Touch-only tablet, give them mobile UI
                $('body').attr('class', 'device-tablet');
                this.deviceType = 'tablet';
            }
        } else {
            $('body').attr('class', 'device-desktop');
            this.deviceType = 'desktop';
        }
    }

    /**
     * Setup responsive behavior and event listeners
     */
    setupResponsiveBehavior() {
        // Re-calculate desktop height and width on window resize
        $(window).on("resize", () => {
            if (window.is_fullpage_mode) return;
            if (window.a_window_is_resizing) return;
            if (window.a_window_sidebar_is_resizing) return;

            this.handleWindowResize();
        });
    }

    /**
     * Handle window resize events
     */
    handleWindowResize() {
        const new_desktop_height = window.innerHeight - window.toolbar_height - window.taskbar_height;
        const new_desktop_width = window.innerWidth;

        $('.window').each((_, el) => {
            // Skip if window is maximized
            if ($(el).attr('data-is_maximized') === "1") return;

            // Skip if window is in fullpage mode
            if ($(el).attr('data-is_fullpage') === "1") return;

            this.resizeWindow(el, new_desktop_width, new_desktop_height);
        });

        window.desktop_height = new_desktop_height;
        window.desktop_width = new_desktop_width;
    }

    /**
     * Resize individual window
     * @param {HTMLElement} el - Window element
     * @param {number} new_desktop_width - New desktop width
     * @param {number} new_desktop_height - New desktop height
     */
    resizeWindow(el, new_desktop_width, new_desktop_height) {
        const pos = $(el).position();
        const id = $(el).attr('id');

        if (!window.original_window_position[id]) {
            window.original_window_position[id] = {
                left: pos.left,
                top: pos.top
            }
        }

        const leftRatio = pos.left / window.desktop_width;
        const topRatio = pos.top / window.desktop_height;

        let left = new_desktop_width * leftRatio;
        let top = new_desktop_height * topRatio;

        const maxLeft = new_desktop_width - $(el).width();
        const maxTop = new_desktop_height - $(el).height();

        // Apply constraints
        const originalLeft = window.original_window_position[id].left;
        const originalTop = window.original_window_position[id].top;

        if (left < 0) left = 0;
        else if (left > maxLeft || originalLeft > maxLeft) left = maxLeft;

        if (top < window.toolbar_height) top = window.toolbar_height;
        else if (top > maxTop || originalTop > maxTop) top = maxTop + window.toolbar_height;

        $(el).css({
            left,
            top
        });
    }

    /**
     * Setup essential meta tags
     */
    setupMetaTags() {
        // Add charset meta tag
        $('head').append(`<meta charset="utf-8">`);

        // Add viewport meta tag for mobile devices
        $('head').append(`<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`);
    }

    /**
     * Detect if running in embedded mode (iframe)
     */
    detectEmbeddedMode() {
        if (window.location !== window.parent.location) {
            window.is_embedded = true;
            window.taskbar_height = 0;
            this.isEmbedded = true;
        } else {
            window.is_embedded = false;
            this.isEmbedded = false;
        }
    }

    /**
     * Detect fullpage mode from URL parameters
     */
    detectFullPageMode() {
        if (window.url_query_params.has('puter.fullpage') && 
            (window.url_query_params.get('puter.fullpage') === 'false' || 
             window.url_query_params.get('puter.fullpage') === '0')) {
            window.is_fullpage_mode = false;
            this.isFullPageMode = false;
        } else if (window.url_query_params.has('puter.fullpage') && 
                   (window.url_query_params.get('puter.fullpage') === 'true' || 
                    window.url_query_params.get('puter.fullpage') === '1')) {
            // In fullpage mode, hide taskbar for better UX
            window.taskbar_height = 0;
            window.is_fullpage_mode = true;
            this.isFullPageMode = true;
        }
    }

    /**
     * Get current device type
     * @returns {string} Device type
     */
    getDeviceType() {
        return this.deviceType;
    }

    /**
     * Check if running in embedded mode
     * @returns {boolean} Embedded status
     */
    isEmbeddedMode() {
        return this.isEmbedded;
    }

    /**
     * Check if running in fullpage mode
     * @returns {boolean} Fullpage status
     */
    isFullPageMode() {
        return this.isFullPageMode;
    }
}