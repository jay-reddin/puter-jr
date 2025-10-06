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

const BaseService = require('./BaseService');
const { LRUCache } = require('lru-cache');

/**
 * Cache Service for performance optimization
 * Provides in-memory caching with LRU eviction policy
 */
class CacheService extends BaseService {
    constructor() {
        super();
        this.caches = new Map();
        this.defaultOptions = {
            max: 1000, // Maximum number of items
            ttl: 1000 * 60 * 5, // 5 minutes TTL
            updateAgeOnGet: true,
            updateAgeOnHas: true,
        };
    }

    /**
     * Get or create a cache instance
     * @param {string} name - Cache name
     * @param {Object} options - Cache options
     * @returns {LRUCache} Cache instance
     */
    getCache(name, options = {}) {
        if (!this.caches.has(name)) {
            const cacheOptions = { ...this.defaultOptions, ...options };
            this.caches.set(name, new LRUCache(cacheOptions));
        }
        return this.caches.get(name);
    }

    /**
     * Get value from cache
     * @param {string} cacheName - Cache name
     * @param {string} key - Cache key
     * @returns {*} Cached value or undefined
     */
    get(cacheName, key) {
        const cache = this.getCache(cacheName);
        return cache.get(key);
    }

    /**
     * Set value in cache
     * @param {string} cacheName - Cache name
     * @param {string} key - Cache key
     * @param {*} value - Value to cache
     * @param {number} ttl - Time to live in milliseconds
     */
    set(cacheName, key, value, ttl = null) {
        const cache = this.getCache(cacheName);
        if (ttl) {
            cache.set(key, value, { ttl });
        } else {
            cache.set(key, value);
        }
    }

    /**
     * Check if key exists in cache
     * @param {string} cacheName - Cache name
     * @param {string} key - Cache key
     * @returns {boolean} True if key exists
     */
    has(cacheName, key) {
        const cache = this.getCache(cacheName);
        return cache.has(key);
    }

    /**
     * Delete key from cache
     * @param {string} cacheName - Cache name
     * @param {string} key - Cache key
     * @returns {boolean} True if key was deleted
     */
    delete(cacheName, key) {
        const cache = this.getCache(cacheName);
        return cache.delete(key);
    }

    /**
     * Clear entire cache
     * @param {string} cacheName - Cache name
     */
    clear(cacheName) {
        const cache = this.getCache(cacheName);
        cache.clear();
    }

    /**
     * Get cache statistics
     * @param {string} cacheName - Cache name
     * @returns {Object} Cache statistics
     */
    getStats(cacheName) {
        const cache = this.getCache(cacheName);
        return {
            size: cache.size,
            max: cache.max,
            calculatedSize: cache.calculatedSize,
        };
    }

    /**
     * Get or set pattern - get from cache or compute and cache
     * @param {string} cacheName - Cache name
     * @param {string} key - Cache key
     * @param {Function} computeFn - Function to compute value if not cached
     * @param {number} ttl - Time to live in milliseconds
     * @returns {Promise<*>} Cached or computed value
     */
    async getOrSet(cacheName, key, computeFn, ttl = null) {
        if (this.has(cacheName, key)) {
            return this.get(cacheName, key);
        }

        const value = await computeFn();
        this.set(cacheName, key, value, ttl);
        return value;
    }

    /**
     * Invalidate cache entries matching pattern
     * @param {string} cacheName - Cache name
     * @param {string|RegExp} pattern - Pattern to match keys
     */
    invalidatePattern(cacheName, pattern) {
        const cache = this.getCache(cacheName);
        const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
        
        for (const key of cache.keys()) {
            if (regex.test(key)) {
                cache.delete(key);
            }
        }
    }

    /**
     * Warm up cache with frequently accessed data
     * @param {string} cacheName - Cache name
     * @param {Array} keys - Keys to warm up
     * @param {Function} computeFn - Function to compute values
     */
    async warmUp(cacheName, keys, computeFn) {
        const promises = keys.map(async (key) => {
            if (!this.has(cacheName, key)) {
                const value = await computeFn(key);
                this.set(cacheName, key, value);
            }
        });

        await Promise.all(promises);
    }
}

module.exports = CacheService;