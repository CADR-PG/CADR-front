import { useEffect, useState } from 'react';
import { Button, TextField } from '@mui/material';
import type { ChatMessage } from '../../types/Community';

interface Props {
  disabled: boolean;
  replyTo: ChatMessage | null;
  editing: ChatMessage | null;
  onCancel: () => void;
  onSend: (content: string) => void;
  onSaveEdit: (content: string) => void;
}

const MAX_LENGTH = 4000;

function MessageInput({
  disabled,
  replyTo,
  editing,
  onCancel,
  onSend,
  onSaveEdit,
}: Props) {
  const [value, setValue] = useState('');

  useEffect(() => {
    setValue(editing?.content ?? '');
  }, [editing]);

  const submit = () => {
    const content = value.trim();
    if (!content) return;
    if (editing) onSaveEdit(content);
    else onSend(content);
    setValue('');
  };

  return (
    <div className="community-input">
      {(replyTo || editing) && (
        <div className="community-input__context">
          <span>
            {editing
              ? 'Editing message'
              : `Replying to ${replyTo?.sender.name}: ${replyTo?.content ?? ''}`}
          </span>
          <button onClick={onCancel}>Cancel</button>
        </div>
      )}
      <div className="community-input__row">
        <TextField
          size="small"
          fullWidth
          multiline
          maxRows={5}
          placeholder={disabled ? 'This chat is read-only' : 'Write a message'}
          value={value}
          disabled={disabled}
          slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <Button
          variant="contained"
          disabled={disabled || !value.trim()}
          onClick={submit}
        >
          {editing ? 'Save' : 'Send'}
        </Button>
      </div>
    </div>
  );
}

export default MessageInput;
