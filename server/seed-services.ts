import { db } from "./db";
import { providers, services } from "@shared/schema";

const mockServices = [
    // INSTAGRAM SERVICES (15 services)
    {
        name: "Instagram Followers - High Quality",
        category: "Followers",
        platform: "instagram",
        rate: "2.50",
        min: 100,
        max: 50000,
        description: "Real-looking Instagram followers with profile pictures. Gradual delivery over 24-48 hours.",
        refillSupported: true,
        providerServiceId: "IG-FL-001"
    },
    {
        name: "Instagram Likes - Instant",
        category: "Likes",
        platform: "instagram",
        rate: "0.80",
        min: 50,
        max: 10000,
        description: "Instant Instagram post likes. Delivered within minutes.",
        refillSupported: false,
        providerServiceId: "IG-LK-001"
    },
    {
        name: "Instagram Views - Fast Delivery",
        category: "Views",
        platform: "instagram",
        rate: "0.50",
        min: 100,
        max: 100000,
        description: "High retention Instagram video views. Start time: 0-1 hour.",
        refillSupported: false,
        providerServiceId: "IG-VW-001"
    },
    {
        name: "Instagram Comments - Custom",
        category: "Comments",
        platform: "instagram",
        rate: "15.00",
        min: 10,
        max: 1000,
        description: "Real custom comments for your Instagram posts. Provide your text.",
        refillSupported: false,
        providerServiceId: "IG-CM-001"
    },
    {
        name: "Instagram Reels Views",
        category: "Reels Views",
        platform: "instagram",
        rate: "0.60",
        min: 500,
        max: 500000,
        description: "Boost your Instagram Reels with high-quality views.",
        refillSupported: false,
        providerServiceId: "IG-RL-001"
    },
    {
        name: "Instagram Reels Likes",
        category: "Reels Likes",
        platform: "instagram",
        rate: "1.20",
        min: 50,
        max: 20000,
        description: "Get likes on your Instagram Reels for better reach.",
        refillSupported: false,
        providerServiceId: "IG-RL-002"
    },
    {
        name: "Instagram Story Views",
        category: "Story Views",
        platform: "instagram",
        rate: "0.70",
        min: 100,
        max: 50000,
        description: "Increase your Instagram story reach with real views.",
        refillSupported: false,
        providerServiceId: "IG-ST-001"
    },
    {
        name: "Instagram IGTV Views",
        category: "IGTV Views",
        platform: "instagram",
        rate: "1.50",
        min: 100,
        max: 100000,
        description: "Boost IGTV video views for better engagement.",
        refillSupported: false,
        providerServiceId: "IG-TV-001"
    },
    {
        name: "Instagram Saves",
        category: "Saves",
        platform: "instagram",
        rate: "2.00",
        min: 50,
        max: 10000,
        description: "Get Instagram post saves to improve algorithm ranking.",
        refillSupported: false,
        providerServiceId: "IG-SV-001"
    },
    {
        name: "Instagram Shares - DM",
        category: "Shares",
        platform: "instagram",
        rate: "5.00",
        min: 20,
        max: 5000,
        description: "Instagram posts shared via direct messages.",
        refillSupported: false,
        providerServiceId: "IG-SH-001"
    },
    {
        name: "Instagram Impressions",
        category: "Impressions",
        platform: "instagram",
        rate: "0.40",
        min: 1000,
        max: 1000000,
        description: "Boost Instagram post impressions for better visibility.",
        refillSupported: false,
        providerServiceId: "IG-IM-001"
    },
    {
        name: "Instagram Reach",
        category: "Reach",
        platform: "instagram",
        rate: "1.80",
        min: 500,
        max: 100000,
        description: "Increase the reach of your Instagram content.",
        refillSupported: false,
        providerServiceId: "IG-RC-001"
    },
    {
        name: "Instagram Auto Likes - Monthly",
        category: "Auto Likes",
        platform: "instagram",
        rate: "25.00",
        min: 1,
        max: 100,
        description: "Automatic likes on your new Instagram posts for 30 days.",
        refillSupported: false,
        providerServiceId: "IG-AL-001"
    },
    {
        name: "Instagram Live Video Views",
        category: "Live Views",
        platform: "instagram",
        rate: "8.00",
        min: 50,
        max: 5000,
        description: "Boost viewers during your Instagram live streams.",
        refillSupported: false,
        providerServiceId: "IG-LV-001"
    },
    {
        name: "Instagram Profile Visits",
        category: "Profile Visits",
        platform: "instagram",
        rate: "1.00",
        min: 100,
        max: 50000,
        description: "Increase Instagram profile visits for better discoverability.",
        refillSupported: false,
        providerServiceId: "IG-PV-001"
    },

    // TIKTOK SERVICES (10 services)
    {
        name: "TikTok Followers - Premium",
        category: "Followers",
        platform: "tiktok",
        rate: "3.50",
        min: 100,
        max: 100000,
        description: "High-quality TikTok followers. Gradual delivery.",
        refillSupported: true,
        providerServiceId: "TT-FL-001"
    },
    {
        name: "TikTok Likes - Fast",
        category: "Likes",
        platform: "tiktok",
        rate: "1.20",
        min: 50,
        max: 50000,
        description: "Fast TikTok video likes. Start in 0-6 hours.",
        refillSupported: false,
        providerServiceId: "TT-LK-001"
    },
    {
        name: "TikTok Views - Max Speed",
        category: "Views",
        platform: "tiktok",
        rate: "0.30",
        min: 1000,
        max: 10000000,
        description: "Ultra-fast TikTok video views. Instant start.",
        refillSupported: false,
        providerServiceId: "TT-VW-001"
    },
    {
        name: "TikTok Comments - Random",
        category: "Comments",
        platform: "tiktok",
        rate: "20.00",
        min: 10,
        max: 1000,
        description: "Random positive comments on TikTok videos.",
        refillSupported: false,
        providerServiceId: "TT-CM-001"
    },
    {
        name: "TikTok Shares",
        category: "Shares",
        platform: "tiktok",
        rate: "3.00",
        min: 50,
        max: 10000,
        description: "Get TikTok video shares for viral potential.",
        refillSupported: false,
        providerServiceId: "TT-SH-001"
    },
    {
        name: "TikTok Saves - Favorites",
        category: "Saves",
        platform: "tiktok",
        rate: "2.50",
        min: 50,
        max: 20000,
        description: "TikTok video saves/favorites for algorithm boost.",
        refillSupported: false,
        providerServiceId: "TT-SV-001"
    },
    {
        name: "TikTok Live Stream Views",
        category: "Live Views",
        platform: "tiktok",
        rate: "12.00",
        min: 20,
        max: 2000,
        description: "Boost viewers during TikTok live streams.",
        refillSupported: false,
        providerServiceId: "TT-LV-001"
    },
    {
        name: "TikTok Live Gifts",
        category: "Live Gifts",
        platform: "tiktok",
        rate: "50.00",
        min: 10,
        max: 500,
        description: "Receive gifts during your TikTok live streams.",
        refillSupported: false,
        providerServiceId: "TT-LG-001"
    },
    {
        name: "TikTok Auto Views - Monthly",
        category: "Auto Views",
        platform: "tiktok",
        rate: "15.00",
        min: 1,
        max: 50,
        description: "Automatic views on new TikTok videos for 30 days.",
        refillSupported: false,
        providerServiceId: "TT-AV-001"
    },
    {
        name: "TikTok Profile Views",
        category: "Profile Views",
        platform: "tiktok",
        rate: "0.80",
        min: 100,
        max: 100000,
        description: "Increase TikTok profile visits and discoverability.",
        refillSupported: false,
        providerServiceId: "TT-PV-001"
    },

    // YOUTUBE SERVICES (10 services)
    {
        name: "YouTube Subscribers - Real",
        category: "Subscribers",
        platform: "youtube",
        rate: "35.00",
        min: 50,
        max: 10000,
        description: "Real YouTube subscribers with profile pictures.",
        refillSupported: true,
        providerServiceId: "YT-SB-001"
    },
    {
        name: "YouTube Views - High Retention",
        category: "Views",
        platform: "youtube",
        rate: "5.00",
        min: 100,
        max: 100000,
        description: "High retention YouTube views (60-90% watch time).",
        refillSupported: false,
        providerServiceId: "YT-VW-001"
    },
    {
        name: "YouTube Likes - Real Users",
        category: "Likes",
        platform: "youtube",
        rate: "15.00",
        min: 50,
        max: 10000,
        description: "Genuine YouTube video likes from real accounts.",
        refillSupported: false,
        providerServiceId: "YT-LK-001"
    },
    {
        name: "YouTube Comments - Positive",
        category: "Comments",
        platform: "youtube",
        rate: "30.00",
        min: 10,
        max: 500,
        description: "Positive custom comments on YouTube videos.",
        refillSupported: false,
        providerServiceId: "YT-CM-001"
    },
    {
        name: "YouTube Watch Time - 4000 Hours",
        category: "Watch Time",
        platform: "youtube",
        rate: "200.00",
        min: 1,
        max: 10,
        description: "Get 4000 watch hours for YouTube monetization.",
        refillSupported: false,
        providerServiceId: "YT-WT-001"
    },
    {
        name: "YouTube Shorts Views",
        category: "Shorts Views",
        platform: "youtube",
        rate: "1.50",
        min: 1000,
        max: 1000000,
        description: "Boost YouTube Shorts with high-quality views.",
        refillSupported: false,
        providerServiceId: "YT-SH-001"
    },
    {
        name: "YouTube Shares",
        category: "Shares",
        platform: "youtube",
        rate: "20.00",
        min: 50,
        max: 5000,
        description: "Get YouTube video shares for better ranking.",
        refillSupported: false,
        providerServiceId: "YT-SR-001"
    },
    {
        name: "YouTube Live Stream Views",
        category: "Live Views",
        platform: "youtube",
        rate: "25.00",
        min: 20,
        max: 1000,
        description: "Concurrent viewers for YouTube live streams.",
        refillSupported: false,
        providerServiceId: "YT-LV-001"
    },
    {
        name: "YouTube Premiere Views",
        category: "Premiere Views",
        platform: "youtube",
        rate: "10.00",
        min: 50,
        max: 5000,
        description: "Get viewers for YouTube Premiere events.",
        refillSupported: false,
        providerServiceId: "YT-PR-001"
    },
    {
        name: "YouTube Dislikes",
        category: "Dislikes",
        platform: "youtube",
        rate: "20.00",
        min: 10,
        max: 1000,
        description: "YouTube video dislikes (for competitor videos).",
        refillSupported: false,
        providerServiceId: "YT-DL-001"
    },

    // FACEBOOK SERVICES (5 services)
    {
        name: "Facebook Page Likes",
        category: "Page Likes",
        platform: "facebook",
        rate: "4.00",
        min: 100,
        max: 50000,
        description: "Quality Facebook page likes from real-looking accounts.",
        refillSupported: true,
        providerServiceId: "FB-PL-001"
    },
    {
        name: "Facebook Post Likes",
        category: "Post Likes",
        platform: "facebook",
        rate: "2.50",
        min: 50,
        max: 10000,
        description: "Get likes on your Facebook posts quickly.",
        refillSupported: false,
        providerServiceId: "FB-LK-001"
    },
    {
        name: "Facebook Followers",
        category: "Followers",
        platform: "facebook",
        rate: "3.80",
        min: 100,
        max: 50000,
        description: "Real Facebook profile/page followers.",
        refillSupported: true,
        providerServiceId: "FB-FL-001"
    },
    {
        name: "Facebook Video Views",
        category: "Video Views",
        platform: "facebook",
        rate: "1.50",
        min: 1000,
        max: 100000,
        description: "High retention Facebook video views.",
        refillSupported: false,
        providerServiceId: "FB-VW-001"
    },
    {
        name: "Facebook Shares",
        category: "Shares",
        platform: "facebook",
        rate: "8.00",
        min: 50,
        max: 5000,
        description: "Get Facebook post shares for viral reach.",
        refillSupported: false,
        providerServiceId: "FB-SH-001"
    },

    // TWITTER/X SERVICES (5 services)
    {
        name: "Twitter Followers - Active",
        category: "Followers",
        platform: "twitter",
        rate: "6.00",
        min: 100,
        max: 50000,
        description: "Active Twitter followers with profile pictures.",
        refillSupported: true,
        providerServiceId: "TW-FL-001"
    },
    {
        name: "Twitter Likes - Fast",
        category: "Likes",
        platform: "twitter",
        rate: "3.00",
        min: 50,
        max: 10000,
        description: "Quick Twitter post likes from real accounts.",
        refillSupported: false,
        providerServiceId: "TW-LK-001"
    },
    {
        name: "Twitter Retweets",
        category: "Retweets",
        platform: "twitter",
        rate: "4.50",
        min: 50,
        max: 10000,
        description: "Get retweets to amplify your Twitter posts.",
        refillSupported: false,
        providerServiceId: "TW-RT-001"
    },
    {
        name: "Twitter Comments - Random",
        category: "Comments",
        platform: "twitter",
        rate: "25.00",
        min: 10,
        max: 500,
        description: "Random engagement comments on Twitter posts.",
        refillSupported: false,
        providerServiceId: "TW-CM-001"
    },
    {
        name: "Twitter Space Listeners",
        category: "Space Listeners",
        platform: "twitter",
        rate: "30.00",
        min: 20,
        max: 1000,
        description: "Get listeners for your Twitter Spaces.",
        refillSupported: false,
        providerServiceId: "TW-SP-001"
    },

    // SPOTIFY SERVICES (5 services)
    {
        name: "Spotify Plays - Worldwide",
        category: "Plays",
        platform: "spotify",
        rate: "2.00",
        min: 1000,
        max: 1000000,
        description: "High-quality Spotify plays from worldwide listeners.",
        refillSupported: false,
        providerServiceId: "SP-PL-001"
    },
    {
        name: "Spotify Plays - USA",
        category: "Plays",
        platform: "spotify",
        rate: "4.50",
        min: 1000,
        max: 500000,
        description: "Targeted USA Spotify plays for better playlisting.",
        refillSupported: false,
        providerServiceId: "SP-PL-002"
    },
    {
        name: "Spotify Followers - Artist",
        category: "Followers",
        platform: "spotify",
        rate: "10.00",
        min: 100,
        max: 50000,
        description: "Get Spotify artist profile followers.",
        refillSupported: true,
        providerServiceId: "SP-FL-001"
    },
    {
        name: "Spotify Monthly Listeners",
        category: "Monthly Listeners",
        platform: "spotify",
        rate: "8.00",
        min: 500,
        max: 100000,
        description: "Increase Spotify monthly listeners count.",
        refillSupported: false,
        providerServiceId: "SP-ML-001"
    },
    {
        name: "Spotify Saves - Playlist",
        category: "Saves",
        platform: "spotify",
        rate: "12.00",
        min: 50,
        max: 10000,
        description: "Get saves on your Spotify tracks/playlists.",
        refillSupported: false,
        providerServiceId: "SP-SV-001"
    }
];

async function seedServices() {
    console.log("🌱 Seeding SMM services...");

    try {
        // Create default provider
        console.log("Creating default provider...");
        const [provider] = await db.insert(providers).values({
            name: "JustAnotherPanel",
            apiUrl: "https://justanotherpanel.com/api/v2",
            apiKey: "demo-api-key",
            isActive: true,
        }).returning();

        console.log(`✅ Provider created: ${provider.name}`);

        // Insert all services
        console.log(`\nInserting ${mockServices.length} services...`);

        for (const service of mockServices) {
            await db.insert(services).values({
                ...service,
                providerId: provider.id,
                isActive: true,
            });
        }

        console.log(`✅ ${mockServices.length} services created successfully!`);
        console.log("\nServices by platform:");

        const platformCounts: Record<string, number> = {};
        mockServices.forEach(s => {
            platformCounts[s.platform] = (platformCounts[s.platform] || 0) + 1;
        });

        Object.entries(platformCounts).forEach(([platform, count]) => {
            console.log(`  - ${platform}: ${count} services`);
        });

    } catch (error) {
        console.error("❌ Error seeding services:", error);
        throw error;
    }
}

// Run if executed directly
if (require.main === module) {
    seedServices()
        .then(() => {
            console.log("\n✨ Seed completed successfully!");
            process.exit(0);
        })
        .catch((error) => {
            console.error("\n💥 Seed failed:", error);
            process.exit(1);
        });
}

export { seedServices };

