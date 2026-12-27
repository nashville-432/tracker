/**
 * js/config.js
 * Phase 4: Supabase Realtime configuration & RNSIT campus GPS bounds.
 *
 * Setup (takes ~10 seconds):
 * 1. Create a free project at https://supabase.com
 * 2. Open Project Settings -> API
 * 3. Paste your Project URL and anon public key below.
 *
 * If left empty, js/liveLocation.js gracefully runs in Local Demo Mode
 * so you can test peer markers on localhost without crashing.
 */

export const SUPABASE_URL = 'https://zufgvovvcffopcpndpgf.supabase.co/rest/v1/';
export const SUPABASE_ANON_KEY = 'sb_publishable_a8K_EsSGw3_iuAPMWr3e8Q_T1QNvtH3';

/**
 * Placeholder GPS bounding box used to project lat/lng onto campus-map.png (0–100%).
 * Calibrate these min/max coordinates to the real corners of your campus map screenshot.
 */
export const CAMPUS_BOUNDS = {
  minLat: 12.9005,
  maxLat: 12.9045,
  minLng: 77.5165,
  maxLng: 77.5215,
};
