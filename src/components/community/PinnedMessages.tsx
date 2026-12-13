import type { ChatMessagePin } from '../../types/Community';
import { formatTime } from './chatUtils';

interface Props {
  pins: ChatMessagePin[];
  onUnpin: (messageId: string) => void;
}

function PinnedMessages({ pins, onUnpin }: Props) {
  if (pins.length === 0) {
    return <div className="community-pinned">No pinned messages</div>;
  }
  return (
    <div className="community-pinned">
      {pins.map((pin) => (
        <div key={pin.message.id} className="community-pinned__item">
          <div>
            <strong>{pin.message.sender.name}</strong>
            <small>{formatTime(pin.message.sentAt)}</small>
            <div>{pin.message.content ?? 'Deleted message'}</div>
          </div>
          <button onClick={() => onUnpin(pin.message.id)}>Unpin</button>
        </div>
      ))}
    </div>
  );
}

export default PinnedMessages;
