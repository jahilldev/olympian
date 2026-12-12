import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

/**
 * The folder the pictures a chat shows are kept in: its project's, or '' for the workspace's
 * root. Given once around a chat, so a picture in its reply, live or stored, its steps or a
 * folded log is kept in the same place without each passing it on.
 */
export const PictureFolderContext = createContext('');

export function usePictureFolder(): string {
  return useContext(PictureFolderContext);
}
