import { type ReactNode } from 'react';

type UICardPanelProps = {
    icon: ReactNode,
    title: string,
    inputLabel: string,
    inputValue: string,
    inputPlaceholder: string,
    inputMaxLenght?: number,
    inputOnChange: React.ChangeEventHandler<HTMLInputElement>,
    btnOnClick: React.MouseEventHandler<HTMLButtonElement>,
    btnLabel: string,
    btnDisabled: boolean
}

export function UICardPanel({ 
    icon,
    title,
    inputLabel,
    inputValue,
    inputPlaceholder,
    inputMaxLenght,
    inputOnChange,
    btnOnClick,
    btnLabel,
    btnDisabled
}: UICardPanelProps) {
    return(
        <div className="card">
          <div className="card-header">
            <span className="card-icon">{icon}</span>
            <div className="card-title">{title}</div>
          </div>
          <div className="form-field">
            <label className="label">{inputLabel}</label>
            <input
              className="input"
              type="text"
              value={inputValue}
              onChange={inputOnChange}
              placeholder={inputPlaceholder}
              {...(inputMaxLenght !== undefined ? { maxLength: inputMaxLenght } : {})}
            />
          </div>
          <button className="primary-btn" onClick={btnOnClick} disabled={btnDisabled}>
            {btnLabel}
          </button>
        </div>
    )
}