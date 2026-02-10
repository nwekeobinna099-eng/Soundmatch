-- Supabase Seed Script: Provider + 50 SMM Services
-- Run this in Supabase SQL Editor AFTER creating tables

-- Step 1: Create Provider
INSERT INTO providers (name, api_url, api_key, is_active)
VALUES ('JustAnotherPanel', 'https://justanotherpanel.com/api/v2', 'demo-api-key', true);

-- Step 2: Insert 50 Services
WITH provider AS (
  SELECT id FROM providers WHERE name = 'JustAnotherPanel' LIMIT 1
)
INSERT INTO services (provider_id, provider_service_id, name, category, platform, rate, min, max, description, refill_supported, is_active)
SELECT 
  provider.id,
  vals.provider_service_id,
  vals.name,
  vals.category,
  vals.platform,
  vals.rate::numeric,
  vals.min,
  vals.max,
  vals.description,
  vals.refill_supported,
  vals.is_active
FROM provider, (VALUES
  -- INSTAGRAM (15)
  ('IG-FL-001', 'Instagram Followers - High Quality', 'Followers', 'instagram', '2.50', 100, 50000, 'Real-looking Instagram followers. Gradual delivery 24-48h.', true, true),
  ('IG-LK-001', 'Instagram Likes - Instant', 'Likes', 'instagram', '0.80', 50, 10000, 'Instant Instagram post likes. Delivered within minutes.', false, true),
  ('IG-VW-001', 'Instagram Views - Fast', 'Views', 'instagram', '0.50', 100, 100000, 'High retention video views. Start time: 0-1 hour.', false, true),
  ('IG-CM-001', 'Instagram Comments - Custom', 'Comments', 'instagram', '15.00', 10, 1000, 'Real custom comments. Provide your text.', false, true),
  ('IG-RL-001', 'Instagram Reels Views', 'Reels Views', 'instagram', '0.60', 500, 500000, 'Boost your Reels with high-quality views.', false, true),
  ('IG-RL-002', 'Instagram Reels Likes', 'Reels Likes', 'instagram', '1.20', 50, 20000, 'Get likes on your Reels for better reach.', false, true),
  ('IG-ST-001', 'Instagram Story Views', 'Story Views', 'instagram', '0.70', 100, 50000, 'Increase story reach with real views.', false, true),
  ('IG-TV-001', 'Instagram IGTV Views', 'IGTV Views', 'instagram', '1.50', 100, 100000, 'Boost IGTV video views for engagement.', false, true),
  ('IG-SV-001', 'Instagram Saves', 'Saves', 'instagram', '2.00', 50, 10000, 'Post saves to improve algorithm ranking.', false, true),
  ('IG-SH-001', 'Instagram Shares - DM', 'Shares', 'instagram', '5.00', 20, 5000, 'Posts shared via direct messages.', false, true),
  ('IG-IM-001', 'Instagram Impressions', 'Impressions', 'instagram', '0.40', 1000, 1000000, 'Boost post impressions for visibility.', false, true),
  ('IG-RC-001', 'Instagram Reach', 'Reach', 'instagram', '1.80', 500, 100000, 'Increase the reach of your content.', false, true),
  ('IG-AL-001', 'Instagram Auto Likes - Monthly', 'Auto Likes', 'instagram', '25.00', 1, 100, 'Automatic likes on new posts for 30 days.', false, true),
  ('IG-LV-001', 'Instagram Live Video Views', 'Live Views', 'instagram', '8.00', 50, 5000, 'Boost viewers during live streams.', false, true),
  ('IG-PV-001', 'Instagram Profile Visits', 'Profile Visits', 'instagram', '1.00', 100, 50000, 'Increase profile visits for discoverability.', false, true),
  
  -- TIKTOK (10)
  ('TT-FL-001', 'TikTok Followers - Premium', 'Followers', 'tiktok', '3.50', 100, 100000, 'High-quality followers. Gradual delivery.', true, true),
  ('TT-LK-001', 'TikTok Likes - Fast', 'Likes', 'tiktok', '1.20', 50, 50000, 'Fast video likes. Start in 0-6 hours.', false, true),
  ('TT-VW-001', 'TikTok Views - Max Speed', 'Views', 'tiktok', '0.30', 1000, 10000000, 'Ultra-fast video views. Instant start.', false, true),
  ('TT-CM-001', 'TikTok Comments - Random', 'Comments', 'tiktok', '20.00', 10, 1000, 'Random positive comments on videos.', false, true),
  ('TT-SH-001', 'TikTok Shares', 'Shares', 'tiktok', '3.00', 50, 10000, 'Get video shares for viral potential.', false, true),
  ('TT-SV-001', 'TikTok Saves - Favorites', 'Saves', 'tiktok', '2.50', 50, 20000, 'Video saves/favorites for algorithm boost.', false, true),
  ('TT-LV-001', 'TikTok Live Stream Views', 'Live Views', 'tiktok', '12.00', 20, 2000, 'Boost viewers during live streams.', false, true),
  ('TT-LG-001', 'TikTok Live Gifts', 'Live Gifts', 'tiktok', '50.00', 10, 500, 'Receive gifts during live streams.', false, true),
  ('TT-AV-001', 'TikTok Auto Views - Monthly', 'Auto Views', 'tiktok', '15.00', 1, 50, 'Automatic views on new videos for 30 days.', false, true),
  ('TT-PV-001', 'TikTok Profile Views', 'Profile Views', 'tiktok', '0.80', 100, 100000, 'Increase profile visits and discoverability.', false, true),
  
  -- YOUTUBE (10)
  ('YT-SB-001', 'YouTube Subscribers - Real', 'Subscribers', 'youtube', '35.00', 50, 10000, 'Real subscribers with profile pictures.', true, true),
  ('YT-VW-001', 'YouTube Views - High Retention', 'Views', 'youtube', '5.00', 100, 100000, 'High retention views (60-90% watch time).', false, true),
  ('YT-LK-001', 'YouTube Likes - Real Users', 'Likes', 'youtube', '15.00', 50, 10000, 'Genuine video likes from real accounts.', false, true),
  ('YT-CM-001', 'YouTube Comments - Positive', 'Comments', 'youtube', '30.00', 10, 500, 'Positive custom comments on videos.', false, true),
  ('YT-WT-001', 'YouTube Watch Time - 4000 Hours', 'Watch Time', 'youtube', '200.00', 1, 10, 'Get 4000 watch hours for monetization.', false, true),
  ('YT-SH-001', 'YouTube Shorts Views', 'Shorts Views', 'youtube', '1.50', 1000, 1000000, 'Boost Shorts with high-quality views.', false, true),
  ('YT-SR-001', 'YouTube Shares', 'Shares', 'youtube', '20.00', 50, 5000, 'Get video shares for better ranking.', false, true),
  ('YT-LV-001', 'YouTube Live Stream Views', 'Live Views', 'youtube', '25.00', 20, 1000, 'Concurrent viewers for live streams.', false, true),
  ('YT-PR-001', 'YouTube Premiere Views', 'Premiere Views', 'youtube', '10.00', 50, 5000, 'Get viewers for Premiere events.', false, true),
  ('YT-DL-001', 'YouTube Dislikes', 'Dislikes', 'youtube', '20.00', 10, 1000, 'Video dislikes (for competitor videos).', false, true),
  
  -- FACEBOOK (5)
  ('FB-PL-001', 'Facebook Page Likes', 'Page Likes', 'facebook', '4.00', 100, 50000, 'Quality page likes from real-looking accounts.', true, true),
  ('FB-LK-001', 'Facebook Post Likes', 'Post Likes', 'facebook', '2.50', 50, 10000, 'Get likes on your posts quickly.', false, true),
  ('FB-FL-001', 'Facebook Followers', 'Followers', 'facebook', '3.80', 100, 50000, 'Real profile/page followers.', true, true),
  ('FB-VW-001', 'Facebook Video Views', 'Video Views', 'facebook', '1.50', 1000, 100000, 'High retention video views.', false, true),
  ('FB-SH-001', 'Facebook Shares', 'Shares', 'facebook', '8.00', 50, 5000, 'Get post shares for viral reach.', false, true),
  
  -- TWITTER (5)
  ('TW-FL-001', 'Twitter Followers - Active', 'Followers', 'twitter', '6.00', 100, 50000, 'Active followers with profile pictures.', true, true),
  ('TW-LK-001', 'Twitter Likes - Fast', 'Likes', 'twitter', '3.00', 50, 10000, 'Quick post likes from real accounts.', false, true),
  ('TW-RT-001', 'Twitter Retweets', 'Retweets', 'twitter', '4.50', 50, 10000, 'Get retweets to amplify your posts.', false, true),
  ('TW-CM-001', 'Twitter Comments - Random', 'Comments', 'twitter', '25.00', 10, 500, 'Random engagement comments on posts.', false, true),
  ('TW-SP-001', 'Twitter Space Listeners', 'Space Listeners', 'twitter', '30.00', 20, 1000, 'Get listeners for your Spaces.', false, true),
  
  -- SPOTIFY (5)
  ('SP-PL-001', 'Spotify Plays - Worldwide', 'Plays', 'spotify', '2.00', 1000, 1000000, 'High-quality plays from worldwide listeners.', false, true),
  ('SP-PL-002', 'Spotify Plays - USA', 'Plays', 'spotify', '4.50', 1000, 500000, 'Targeted USA plays for better playlisting.', false, true),
  ('SP-FL-001', 'Spotify Followers - Artist', 'Followers', 'spotify', '10.00', 100, 50000, 'Get artist profile followers.', true, true),
  ('SP-ML-001', 'Spotify Monthly Listeners', 'Monthly Listeners', 'spotify', '8.00', 500, 100000, 'Increase monthly listeners count.', false, true),
  ('SP-SV-001', 'Spotify Saves - Playlist', 'Saves', 'spotify', '12.00', 50, 10000, 'Get saves on your tracks/playlists.', false, true)
) AS vals(provider_service_id, name, category, platform, rate, min, max, description, refill_supported, is_active);

-- Verify the results
SELECT 
  COUNT(*) as service_count,
  (SELECT name FROM providers WHERE name = 'JustAnotherPanel') as provider_name
FROM services;
