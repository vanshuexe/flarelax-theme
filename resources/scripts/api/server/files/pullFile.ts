import http from '@/api/http';

interface PullOptions {
    directory?: string;
    filename?: string;
    useHeader?: boolean;
    foreground?: boolean;
}

// Instructs Wings to download a remote file into the server (server-side, no browser CORS).
export default async (uuid: string, url: string, options: PullOptions = {}): Promise<void> => {
    await http.post(`/api/client/servers/${uuid}/files/pull`, {
        url,
        directory: options.directory ?? '/',
        filename: options.filename,
        use_header: options.useHeader ?? true,
        foreground: options.foreground ?? false,
    });
};
