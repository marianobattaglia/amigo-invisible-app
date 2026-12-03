import { useState } from 'react';
import { UICardPanel } from './UICardPanel';

type UIGroupAddProps = {
  hasAnyGroup: boolean;
  onBackToList: () => void;
  onCreateGroup: (name: string) => void;
  onJoinGroup: (code: string) => void;
};

export function UIGroupAdd({ hasAnyGroup, onBackToList, onCreateGroup, onJoinGroup }: UIGroupAddProps) {
  const [newName, setNewName] = useState('');
  const [joinCode, setJoinCode] = useState('');

  return (
    <div className="home-section">
      {hasAnyGroup && (
        <button className="back-btn" onClick={onBackToList} aria-label="Volver">←</button>
      )}

      <div className="cards-grid">
        <UICardPanel
          icon='+'
          title='Crear Nueva Sesión'
          inputLabel='Nombre de la sesión (ej: Navidad 🎅🎄)'
          inputValue={newName}
          inputPlaceholder='Nombre de la sesión'
          inputOnChange={e => setNewName(e.target.value)}
          btnOnClick={() => onCreateGroup(newName)}
          btnLabel='Crear'
          btnDisabled={newName.trim().length <= 4}
        />

        <UICardPanel
          icon='🔎'
          title='Unirse a una Sesión'
          inputLabel='CÓDIGO DE SESIÓN (6 CARACTERES)'
          inputValue={joinCode}
          inputPlaceholder='ABC123'
          inputMaxLenght={6} // TODO: agregar codigo de grupo al backend
          inputOnChange={e => setJoinCode(e.target.value.toUpperCase())} // TODO: agregar codigo de grupo al backend
          btnOnClick={() => onJoinGroup(joinCode)}
          btnDisabled={joinCode.trim().length !== 6} // TODO: agregar codigo de grupo al backend
          btnLabel='Unirse'
        />
      </div>

      <p className="footnote" style={{ textAlign: 'center' }}>
        Crea una sesión o únete con el código que te compartieron
      </p>
    </div>
  );
}


