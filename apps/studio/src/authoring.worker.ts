/**
 * Background thread for PSD import and merging, so large files don't freeze
 * the Studio. Receives one {@link AuthoringRequest} per message and answers
 * with an {@link AuthoringResponse}.
 *
 * @module
 */
import {
  handleAuthoringRequest,
  textureBuffers,
  type AuthoringRequest,
  type AuthoringResponse,
} from './authoring-io.js';

/** The parts of the worker scope used here. */
interface WorkerScope {
  /**
   * Sends a message to the page.
   *
   * @param message - The message.
   * @param transfer - Buffers to move rather than copy.
   */
  postMessage(message: AuthoringResponse, transfer: Transferable[]): void;
  /**
   * Listens for messages from the page.
   *
   * @param type - Always `message`.
   * @param listener - Receives each message.
   */
  addEventListener(
    type: 'message',
    listener: (event: MessageEvent<AuthoringRequest>) => void,
  ): void;
}

const scope = self as unknown as WorkerScope;

scope.addEventListener('message', (event) => {
  handleAuthoringRequest(event.data).then(
    (doc) => scope.postMessage({ ok: true, doc }, textureBuffers(doc)),
    (error: unknown) =>
      scope.postMessage(
        { ok: false, message: error instanceof Error ? error.message : String(error) },
        [],
      ),
  );
});
