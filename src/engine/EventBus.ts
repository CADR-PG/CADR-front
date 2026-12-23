export type EventMessageType =
  | 'collisionEnter'
  | 'collisionExit'
  | 'intersectEnter'
  | 'intersectExit'
  | 'contactForce'
  | 'animationFinished';

export interface EventMessageData {
  type: EventMessageType;
}

interface EventMessage<T extends EventMessageData> {
  data: T;
}

type Subscribers = Partial<
  Record<EventMessageType, ((data: EventMessageData) => void)[]>
>;

export class EventBus {
  static #instance: EventBus;
  subscribers: Subscribers = {};
  #listeners = new Set<() => void>();

  public static get instance(): EventBus {
    if (!EventBus.#instance) {
      EventBus.#instance = new EventBus();
    }
    return EventBus.#instance;
  }

  subscribe(
    event: EventMessageType,
    callback: (data: EventMessageData) => void,
  ) {
    if (!this.subscribers[event]) {
      this.subscribers[event] = [];
    }
    this.subscribers[event]!.push(callback);
    this.#notify();
  }

  clear() {
    this.subscribers = {};
    this.#notify();
  }

  hasSubscribers(event: EventMessageType) {
    return !!this.subscribers[event]?.length;
  }

  // Notifies when the set of subscribed events changes, so React can
  // enable/disable event sources that are expensive to keep on.
  listen(listener: () => void) {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  #notify() {
    this.#listeners.forEach((listener) => listener());
  }

  publish<T extends EventMessageData>(event: EventMessage<T>) {
    const callbacks = this.subscribers[event.data.type];

    if (!callbacks) return;

    for (const callback of callbacks) {
      try {
        callback(event.data);
      } catch (e) {
        console.error(e);
      }
    }
  }
}
