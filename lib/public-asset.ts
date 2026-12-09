/** Prefix public assets with the deployment path, empty for root deployments. */
export function publicAsset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH || ''}${path}`
}
