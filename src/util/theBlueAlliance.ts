import { MatchData } from '../types/matchData';
import { EventData } from '../types/eventData';
import { Result } from '../types/result';

const TBA_API_BASE_URL = 'https://www.thebluealliance.com/api/v3';

/**
 * Build-time settings, filled from the TBA_API_KEY GitHub secret and the
 * TBA_EVENT_KEY repository variable by the deploy workflow. Vite inlines them into the bundle, so
 * anyone who can open the site can read them: use a dedicated read-only key.
 */
const buildApiKey = import.meta.env.VITE_TBA_API_KEY?.trim() || undefined;
const buildEventKey = import.meta.env.VITE_TBA_EVENT_KEY?.trim() || undefined;

/** The event this deployment is set up for, e.g. `2026mnmi`, if configured. */
export function getConfiguredEventKey() {
  return buildEventKey;
}

// Without a build-time key, ask once per tab when schedules are used.
let readKey: string | undefined;
function getTBAApiKey() {
  if (buildApiKey) return buildApiKey;
  if (!readKey) {
    readKey = window
      .prompt(
        'Enter your Blue Alliance read key for this tab. Cancel to continue scouting manually.',
      )
      ?.trim();
  }
  return readKey;
}

/**
 * Extract a user-friendly error message from an HTTP response
 */
async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const bodyText = await response.text();

    if (bodyText) {
      try {
        const bodyJson = JSON.parse(bodyText);

        // Handle TBA API specific error format
        if (bodyJson.Error) {
          // Extract just the error message part, removing any prefix like "team key:"
          return bodyJson.Error.replace(/^.*?:\s*/, '');
        }

        if (bodyJson.message) {
          return bodyJson.message;
        }
      } catch {
        // If JSON parsing fails, return the raw text
        return bodyText;
      }
    }

    // Default messages based on status code if no specific message was found
    if (response.status === 404) {
      return 'Resource not found';
    } else if (response.status === 403) {
      return 'Access denied';
    } else if (response.status === 429) {
      return 'Too many requests, please try again later';
    }

    return `Server error (${response.status})`;
  } catch (error) {
    return `Error ${response.status}`;
  }
}

/**
 * Base function to fetch data from The Blue Alliance API
 */
async function fetchTBAData<T>(endpoint: string): Promise<Result<T>> {
  // Check first so we do not ask for a key that cannot be used.
  if (!navigator.onLine) {
    return {
      success: false,
      error: new Error(
        'You are offline. A schedule already on this device still works; otherwise enter match and team numbers by hand.',
      ),
    };
  }

  try {
    // Build-time key if one is configured, otherwise the per-tab prompt
    const tbaApiKey = getTBAApiKey();

    if (!tbaApiKey) {
      return {
        success: false,
        error: new Error(
          'Schedule download cancelled. Manual scouting is available.',
        ),
      };
    }

    const response = await fetch(TBA_API_BASE_URL + endpoint, {
      redirect: 'error',
      headers: { 'X-TBA-Auth-Key': tbaApiKey },
    });
    if (response.status === 401 || response.status === 403) readKey = undefined;

    if (!response.ok) {
      const errorDetail = await extractErrorMessage(response);
      throw new Error(errorDetail);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('TBA API error:', error);
    return { success: false, error: error as Error };
  }
}

/**
 * Fetches events for a specific team and year
 */
export async function fetchTeamEvents(
  teamNumber: number,
  year?: number,
): Promise<Result<EventData[]>> {
  const currentYear = year || new Date().getFullYear();
  const teamKey = `frc${teamNumber}`;
  const endpoint = `/team/${teamKey}/events/${currentYear}`;

  try {
    const result = await fetchTBAData<EventData[]>(endpoint);
    return result;
  } catch (error) {
    // Add context to the error message
    const errorMessage = `Failed fetching events: ${(error as Error).message}`;
    return { success: false, error: new Error(errorMessage) };
  }
}

/**
 * Fetches matches for a specific event
 */
export async function fetchEventMatches(
  eventKey: string,
): Promise<Result<MatchData[]>> {
  const endpoint = `/event/${eventKey}/matches`;

  try {
    const result = await fetchTBAData<MatchData[]>(endpoint);
    return result;
  } catch (error) {
    const errorMessage = `Failed fetching matches: ${(error as Error).message}`;
    return { success: false, error: new Error(errorMessage) };
  }
}
