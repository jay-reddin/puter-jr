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

const { Context } = require('../util/context');

/**
 * Performance Middleware
 * Adds performance monitoring and optimization features
 */
class PerformanceMiddleware {
    constructor() {
        this.metrics = new Map();
        this.slowQueryThreshold = 1000; // 1 second
        this.memoryThreshold = 100 * 1024 * 1024; // 100MB
    }

    /**
     * Middleware function for Express
     * @param {Object} req - Express request object
     * @param {Object} res - Express response object
     * @param {Function} next - Next middleware function
     */
    middleware(req, res, next) {
        const startTime = Date.now();
        const startMemory = process.memoryUsage();

        // Add performance tracking to request
        req.performance = {
            startTime,
            startMemory,
            queries: [],
            cacheHits: 0,
            cacheMisses: 0,
        };

        // Override res.end to capture response metrics
        const originalEnd = res.end;
        res.end = function(chunk, encoding) {
            const endTime = Date.now();
            const endMemory = process.memoryUsage();
            const duration = endTime - startTime;
            const memoryDelta = endMemory.heapUsed - startMemory.heapUsed;

            // Log slow requests
            if (duration > this.slowQueryThreshold) {
                console.warn(`Slow request detected: ${req.method} ${req.path} took ${duration}ms`);
            }

            // Log high memory usage
            if (memoryDelta > this.memoryThreshold) {
                console.warn(`High memory usage detected: ${req.method} ${req.path} used ${memoryDelta} bytes`);
            }

            // Store metrics
            this.storeMetrics(req, duration, memoryDelta);

            // Add performance headers
            res.set('X-Response-Time', `${duration}ms`);
            res.set('X-Memory-Delta', `${memoryDelta} bytes`);

            // Call original end
            originalEnd.call(this, chunk, encoding);
        }.bind(this);

        next();
    }

    /**
     * Store performance metrics
     * @param {Object} req - Express request object
     * @param {number} duration - Request duration in milliseconds
     * @param {number} memoryDelta - Memory delta in bytes
     */
    storeMetrics(req, duration, memoryDelta) {
        const key = `${req.method}:${req.path}`;
        
        if (!this.metrics.has(key)) {
            this.metrics.set(key, {
                count: 0,
                totalDuration: 0,
                totalMemory: 0,
                maxDuration: 0,
                maxMemory: 0,
                avgDuration: 0,
                avgMemory: 0,
            });
        }

        const metrics = this.metrics.get(key);
        metrics.count++;
        metrics.totalDuration += duration;
        metrics.totalMemory += memoryDelta;
        metrics.maxDuration = Math.max(metrics.maxDuration, duration);
        metrics.maxMemory = Math.max(metrics.maxMemory, memoryDelta);
        metrics.avgDuration = metrics.totalDuration / metrics.count;
        metrics.avgMemory = metrics.totalMemory / metrics.count;
    }

    /**
     * Get performance metrics
     * @returns {Object} Performance metrics
     */
    getMetrics() {
        const result = {};
        for (const [key, metrics] of this.metrics) {
            result[key] = { ...metrics };
        }
        return result;
    }

    /**
     * Clear performance metrics
     */
    clearMetrics() {
        this.metrics.clear();
    }

    /**
     * Get slow queries
     * @param {number} threshold - Duration threshold in milliseconds
     * @returns {Array} Slow query information
     */
    getSlowQueries(threshold = this.slowQueryThreshold) {
        const slowQueries = [];
        for (const [key, metrics] of this.metrics) {
            if (metrics.avgDuration > threshold) {
                slowQueries.push({
                    endpoint: key,
                    avgDuration: metrics.avgDuration,
                    maxDuration: metrics.maxDuration,
                    count: metrics.count,
                });
            }
        }
        return slowQueries.sort((a, b) => b.avgDuration - a.avgDuration);
    }

    /**
     * Database query performance wrapper
     * @param {Function} queryFn - Database query function
     * @param {string} queryName - Name of the query for tracking
     * @returns {Function} Wrapped query function
     */
    wrapQuery(queryFn, queryName) {
        return async function(...args) {
            const startTime = Date.now();
            const startMemory = process.memoryUsage();

            try {
                const result = await queryFn.apply(this, args);
                const duration = Date.now() - startTime;
                const memoryDelta = process.memoryUsage().heapUsed - startMemory.heapUsed;

                // Log slow queries
                if (duration > this.slowQueryThreshold) {
                    console.warn(`Slow query detected: ${queryName} took ${duration}ms`);
                }

                // Track query performance
                this.trackQuery(queryName, duration, memoryDelta);

                return result;
            } catch (error) {
                const duration = Date.now() - startTime;
                console.error(`Query failed: ${queryName} after ${duration}ms`, error);
                throw error;
            }
        }.bind(this);
    }

    /**
     * Track database query performance
     * @param {string} queryName - Name of the query
     * @param {number} duration - Query duration in milliseconds
     * @param {number} memoryDelta - Memory delta in bytes
     */
    trackQuery(queryName, duration, memoryDelta) {
        const key = `query:${queryName}`;
        
        if (!this.metrics.has(key)) {
            this.metrics.set(key, {
                count: 0,
                totalDuration: 0,
                totalMemory: 0,
                maxDuration: 0,
                maxMemory: 0,
                avgDuration: 0,
                avgMemory: 0,
            });
        }

        const metrics = this.metrics.get(key);
        metrics.count++;
        metrics.totalDuration += duration;
        metrics.totalMemory += memoryDelta;
        metrics.maxDuration = Math.max(metrics.maxDuration, duration);
        metrics.maxMemory = Math.max(metrics.maxMemory, memoryDelta);
        metrics.avgDuration = metrics.totalDuration / metrics.count;
        metrics.avgMemory = metrics.totalMemory / metrics.count;
    }

    /**
     * Cache performance wrapper
     * @param {Function} cacheFn - Cache function
     * @param {string} cacheName - Name of the cache operation
     * @returns {Function} Wrapped cache function
     */
    wrapCache(cacheFn, cacheName) {
        return async function(...args) {
            const startTime = Date.now();
            
            try {
                const result = await cacheFn.apply(this, args);
                const duration = Date.now() - startTime;

                // Track cache performance
                this.trackCache(cacheName, duration, result !== undefined);

                return result;
            } catch (error) {
                const duration = Date.now() - startTime;
                console.error(`Cache operation failed: ${cacheName} after ${duration}ms`, error);
                throw error;
            }
        }.bind(this);
    }

    /**
     * Track cache performance
     * @param {string} cacheName - Name of the cache operation
     * @param {number} duration - Operation duration in milliseconds
     * @param {boolean} hit - Whether it was a cache hit
     */
    trackCache(cacheName, duration, hit) {
        const key = `cache:${cacheName}`;
        
        if (!this.metrics.has(key)) {
            this.metrics.set(key, {
                count: 0,
                hits: 0,
                misses: 0,
                totalDuration: 0,
                avgDuration: 0,
                hitRate: 0,
            });
        }

        const metrics = this.metrics.get(key);
        metrics.count++;
        metrics.totalDuration += duration;
        metrics.avgDuration = metrics.totalDuration / metrics.count;

        if (hit) {
            metrics.hits++;
        } else {
            metrics.misses++;
        }

        metrics.hitRate = metrics.hits / metrics.count;
    }

    /**
     * Get cache performance metrics
     * @returns {Object} Cache performance metrics
     */
    getCacheMetrics() {
        const cacheMetrics = {};
        for (const [key, metrics] of this.metrics) {
            if (key.startsWith('cache:')) {
                const cacheName = key.replace('cache:', '');
                cacheMetrics[cacheName] = { ...metrics };
            }
        }
        return cacheMetrics;
    }

    /**
     * Get query performance metrics
     * @returns {Object} Query performance metrics
     */
    getQueryMetrics() {
        const queryMetrics = {};
        for (const [key, metrics] of this.metrics) {
            if (key.startsWith('query:')) {
                const queryName = key.replace('query:', '');
                queryMetrics[queryName] = { ...metrics };
            }
        }
        return queryMetrics;
    }
}

module.exports = PerformanceMiddleware;