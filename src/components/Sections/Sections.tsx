import { useQRScoutState } from '../../store/store';
import FormSection from './FormSection';

export function Sections() {
  const formData = useQRScoutState(state => state.formData);
  const configRevision = useQRScoutState(state => state.configRevision);
  return (
    <>
      {formData.sections.map(section => {
        // Re-create the inputs whenever a config is loaded so their local state
        // starts from the new config's defaults, matching the store.
        return (
          <FormSection
            key={`${configRevision}_${section.name}`}
            name={section.name}
          />
        );
      })}
    </>
  );
}
