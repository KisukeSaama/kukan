import { useLayoutEffect, useRef, useState } from 'react';
import { Check, FilePenLine } from 'lucide-react';
import { normalizeProjectName } from './project-name';

export function ProjectName({
  projectName,
  onRename,
}: {
  projectName: string;
  onRename: (name: string) => void;
}) {
  const [isEditing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    if (!isEditing && restoreFocus.current) {
      editButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [isEditing]);

  function finishEditing() {
    restoreFocus.current = true;
    setEditing(false);
  }

  if (!isEditing) {
    return (
      <button
        ref={editButton}
        type="button"
        className="project-name project-name-trigger"
        aria-label={`Renommer le projet ${projectName}`}
        title="Renommer le projet"
        onClick={() => setEditing(true)}
      >
        <FilePenLine aria-hidden="true" size={15} />
        <span className="truncate">{projectName}</span>
      </button>
    );
  }

  return (
    <form
      className="project-name project-name-form"
      onSubmit={(event) => {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get('projectName');
        onRename(normalizeProjectName(String(name ?? '')));
        finishEditing();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          finishEditing();
        }
      }}
    >
      <input
        aria-label="Nom du projet"
        name="projectName"
        autoComplete="off"
        autoFocus
        defaultValue={projectName}
      />
      <button
        type="submit"
        className="project-name-confirm"
        aria-label="Valider le nom du projet"
        title="Valider le nom du projet (Entrée)"
      >
        <Check aria-hidden="true" size={17} />
      </button>
    </form>
  );
}
