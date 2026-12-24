import { useState, useCallback, useEffect } from 'react';
import { useQRScoutState, setMatchData } from '@/store/store';
import {
  fetchTeamEvents,
  fetchEventMatches,
  getConfiguredEventKey,
} from '@/util/theBlueAlliance';
import { EventData } from '@/types/eventData';
import { EventSelectionDialog } from './EventSelectionDialog';
import { Button } from '@/components/ui/button';
import { Database, Loader2 } from 'lucide-react';

type MatchDataFetcherProps = {
  onError: (message: string) => void;
  className?: string;
};

/**
 * A self-contained component for fetching and processing match data from The Blue Alliance,
 * including its own button and dialog handling.
 */
export function MatchDataFetcher({
  onError,
  className,
}: MatchDataFetcherProps) {
  const [events, setEvents] = useState<EventData[]>([]);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const formData = useQRScoutState(state => state.formData);
  const matchData = useQRScoutState(state => state.matchData);
  const configuredEventKey = getConfiguredEventKey();

  // The deployment's event can change between builds. Drop a stored schedule
  // from any other event so the form never assigns teams from the wrong one.
  useEffect(() => {
    if (
      configuredEventKey &&
      matchData?.some(match => match.event_key !== configuredEventKey)
    ) {
      setMatchData([]);
    }
  }, [configuredEventKey, matchData]);

  const fetchConfiguredEvent = useCallback(async () => {
    if (!configuredEventKey) return;
    onError('');
    try {
      setIsLoading(true);
      const result = await fetchEventMatches(configuredEventKey);
      if (!result.success) {
        onError(result.error.message);
        return;
      }
      if (result.data.length === 0) {
        onError('No match data available for this event yet');
        return;
      }
      setMatchData(result.data);
    } catch (error) {
      onError(
        'Failed to fetch match data. Please check your internet connection.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [configuredEventKey, onError]);

  const fetchEvents = useCallback(async () => {
    onError('');
    try {
      setIsLoading(true);
      const teamNumber = formData.teamNumber;
      if (!teamNumber) {
        onError('Team number is required to fetch event data');
        return;
      }

      const year = formData.year;

      const result = await fetchTeamEvents(teamNumber, year);

      if (!result.success) {
        onError(result.error.message);
        return;
      }

      if (result.data.length === 0) {
        onError('No events found for this team in the current year');
        return;
      }

      setEvents(result.data);
      setIsEventDialogOpen(true);
    } catch (error) {
      onError(
        'Failed to fetch event data. Please check your internet connection.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [formData, onError]);

  const handleEventSelected = useCallback(async (eventKey: string) => {
    const result = await fetchEventMatches(eventKey);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    if (result.data.length === 0) {
      throw new Error('No match data available for this event yet');
    }

    // Store match data and close dialog
    setMatchData(result.data);
    setIsEventDialogOpen(false);
  }, []);

  return (
    <>
      <EventSelectionDialog
        isOpen={isEventDialogOpen}
        onOpenChange={setIsEventDialogOpen}
        events={events}
        onEventSelected={handleEventSelected}
        onClose={() => setIsEventDialogOpen(false)}
      />

      <Button
        variant="secondary"
        onClick={configuredEventKey ? fetchConfiguredEvent : fetchEvents}
        className={className}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin" />
        ) : (
          <Database className="h-5 w-5 flex-shrink-0" />
        )}
        <span className="overflow-hidden text-ellipsis">
          {isLoading ? 'Loading...' : 'Prefill Match Data'}
        </span>
      </Button>
    </>
  );
}
