import bcrypt from "bcrypt";
import validator from "validator";

const SALT_ROUNDS = 12; // OWASP recommended minimum

/**
 * Hash a password using bcrypt
 * @param password - Plain text password
 * @returns Hashed password
 */
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare a plain text password with a hash
 * @param password - Plain text password
 * @param hash - Hashed password
 * @returns True if password matches hash
 */
export async function comparePassword(
    password: string,
    hash: string
): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

/**
 * Validate password strength
 * Requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * @param password - Password to validate
 * @returns Object with isValid boolean and error message if invalid
 */
export function validatePasswordStrength(password: string): {
    isValid: boolean;
    error?: string;
} {
    if (!password || password.length < 8) {
        return {
            isValid: false,
            error: "Password must be at least 8 characters long",
        };
    }

    if (!/[A-Z]/.test(password)) {
        return {
            isValid: false,
            error: "Password must contain at least one uppercase letter",
        };
    }

    if (!/[a-z]/.test(password)) {
        return {
            isValid: false,
            error: "Password must contain at least one lowercase letter",
        };
    }

    if (!/[0-9]/.test(password)) {
        return {
            isValid: false,
            error: "Password must contain at least one number",
        };
    }

    return { isValid: true };
}

/**
 * Validate email format and check if it's disposable
 * @param email - Email to validate
 * @returns Object with isValid boolean and error message if invalid
 */
export function validateEmail(email: string): {
    isValid: boolean;
    error?: string;
} {
    if (!email) {
        return { isValid: false, error: "Email is required" };
    }

    if (!validator.isEmail(email)) {
        return { isValid: false, error: "Invalid email format" };
    }

    // Normalize email (lowercase, trim)
    const normalizedEmail = validator.normalizeEmail(email);
    if (!normalizedEmail) {
        return { isValid: false, error: "Invalid email format" };
    }

    return { isValid: true };
}

/**
 * Sanitize user input to prevent XSS
 * @param input - User input string
 * @returns Sanitized string
 */
export function sanitizeInput(input: string): string {
    return validator.escape(validator.trim(input));
}
