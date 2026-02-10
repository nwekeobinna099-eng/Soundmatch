export function Logo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
    if (compact) {
        // Compact version - just the icon
        return (
            <svg
                viewBox="0 0 150 150"
                xmlns="http://www.w3.org/2000/svg"
                className={className}
            >
                <defs>
                    <linearGradient id="mainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: "#2563eb", stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: "#3b82f6", stopOpacity: 1 }} />
                    </linearGradient>

                    <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" style={{ stopColor: "#60a5fa", stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: "#93c5fd", stopOpacity: 1 }} />
                    </linearGradient>
                </defs>

                {/* Icon: Growth Chart with Connection Nodes */}
                <g transform="translate(0, 0)">
                    {/* Base circle */}
                    <circle cx="75" cy="75" r="70" fill="url(#mainGradient)" opacity="0.1" />

                    {/* Growth bars */}
                    <rect x="35" y="95" width="18" height="40" rx="4" fill="url(#mainGradient)" opacity="0.6" />
                    <rect x="60" y="75" width="18" height="60" rx="4" fill="url(#mainGradient)" opacity="0.8" />
                    <rect x="85" y="55" width="18" height="80" rx="4" fill="url(#mainGradient)" />
                    <rect x="110" y="35" width="18" height="100" rx="4" fill="url(#accentGradient)" />

                    {/* Connection nodes */}
                    <circle cx="44" cy="90" r="6" fill="#2563eb" />
                    <circle cx="69" cy="70" r="6" fill="#3b82f6" />
                    <circle cx="94" cy="50" r="6" fill="#60a5fa" />
                    <circle cx="119" cy="30" r="6" fill="#93c5fd" />

                    {/* Connection lines */}
                    <line x1="44" y1="90" x2="69" y2="70" stroke="url(#mainGradient)" strokeWidth="2" opacity="0.5" />
                    <line x1="69" y1="70" x2="94" y2="50" stroke="url(#mainGradient)" strokeWidth="2" opacity="0.5" />
                    <line x1="94" y1="50" x2="119" y2="30" stroke="url(#accentGradient)" strokeWidth="2" opacity="0.5" />

                    {/* Upward arrow */}
                    <path d="M 125 25 L 135 15 L 145 25" stroke="#60a5fa" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </g>
            </svg>
        );
    }

    // Full logo with text
    return (
        <svg
            viewBox="0 0 800 300"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            {/* Background */}
            <rect width="800" height="300" fill="transparent" />

            {/* Gradient Definitions */}
            <defs>
                <linearGradient id="mainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: "#2563eb", stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: "#3b82f6", stopOpacity: 1 }} />
                </linearGradient>

                <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style={{ stopColor: "#60a5fa", stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: "#93c5fd", stopOpacity: 1 }} />
                </linearGradient>
            </defs>

            {/* Icon: Growth Chart with Connection Nodes */}
            <g transform="translate(80, 75)">
                {/* Base circle */}
                <circle cx="75" cy="75" r="70" fill="url(#mainGradient)" opacity="0.1" />

                {/* Growth bars */}
                <rect x="35" y="95" width="18" height="40" rx="4" fill="url(#mainGradient)" opacity="0.6" />
                <rect x="60" y="75" width="18" height="60" rx="4" fill="url(#mainGradient)" opacity="0.8" />
                <rect x="85" y="55" width="18" height="80" rx="4" fill="url(#mainGradient)" />
                <rect x="110" y="35" width="18" height="100" rx="4" fill="url(#accentGradient)" />

                {/* Connection nodes */}
                <circle cx="44" cy="90" r="6" fill="#2563eb" />
                <circle cx="69" cy="70" r="6" fill="#3b82f6" />
                <circle cx="94" cy="50" r="6" fill="#60a5fa" />
                <circle cx="119" cy="30" r="6" fill="#93c5fd" />

                {/* Connection lines */}
                <line x1="44" y1="90" x2="69" y2="70" stroke="url(#mainGradient)" strokeWidth="2" opacity="0.5" />
                <line x1="69" y1="70" x2="94" y2="50" stroke="url(#mainGradient)" strokeWidth="2" opacity="0.5" />
                <line x1="94" y1="50" x2="119" y2="30" stroke="url(#accentGradient)" strokeWidth="2" opacity="0.5" />

                {/* Upward arrow */}
                <path d="M 125 25 L 135 15 L 145 25" stroke="#60a5fa" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {/* Text: GrowthMedia */}
            <g transform="translate(280, 150)">
                {/* "Growth" in bold */}
                <text x="0" y="0" fontFamily="'Inter', 'Segoe UI', system-ui, sans-serif" fontSize="72" fontWeight="800" fill="#1f2937" letterSpacing="-2">
                    Growth
                </text>

                {/* "Media" in regular weight with gradient */}
                <text x="258" y="0" fontFamily="'Inter', 'Segoe UI', system-ui, sans-serif" fontSize="72" fontWeight="400" fill="url(#accentGradient)" letterSpacing="-2">
                    Media
                </text>

                {/* Tagline */}
                <text x="2" y="35" fontFamily="'Inter', 'Segoe UI', system-ui, sans-serif" fontSize="18" fontWeight="400" fill="#6b7280" letterSpacing="3">
                    SOCIAL MEDIA MARKETING
                </text>
            </g>

            {/* Decorative element */}
            <circle cx="750" cy="50" r="4" fill="#60a5fa" opacity="0.6" />
            <circle cx="765" cy="60" r="3" fill="#3b82f6" opacity="0.4" />
            <circle cx="740" cy="65" r="2.5" fill="#2563eb" opacity="0.3" />
        </svg>
    );
}
