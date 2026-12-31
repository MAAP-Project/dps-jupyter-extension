// Helpers for custom job output locations. Kept free of JupyterLab imports so
// they can be unit tested on their own.

const ORG_BUCKET_NAME_PREFIX = 'nasa-maap-';
const ORG_BUCKETS_MOUNT = 'my-team-buckets';

export interface JobOutput {
  // Set by the API. null means the output has no workspace folder, undefined
  // means the API predates the field.
  workspace_path?: string | null;
  links?: Record<string, unknown>[];
}

export const getOutputS3Uri = (output: JobOutput): string | undefined => {
  for (const link of output.links ?? []) {
    const uri = Object.values(link).find(
      (val): val is string => typeof val === 'string' && val.startsWith('s3://')
    );
    if (uri) {
      return uri;
    }
  }
  return undefined;
};

// Accepts s3://<endpoint>:80/<bucket>/<key> and s3://<bucket>/<key>
const parseS3Uri = (uri: string): { bucket: string; key: string } => {
  let rest = uri.slice('s3://'.length);
  const port = rest.indexOf(':80/');
  if (port !== -1) {
    rest = rest.slice(port + ':80/'.length);
  }
  const [bucket, ...key] = rest.split('/');
  return { bucket, key: key.join('/') };
};

export const getOutputWorkspacePath = (output: JobOutput): string | undefined => {
  if (output.workspace_path !== undefined) {
    return output.workspace_path ?? undefined;
  }

  const uri = getOutputS3Uri(output);
  if (!uri) {
    return undefined;
  }

  const { bucket, key } = parseS3Uri(uri);
  if (bucket.startsWith(ORG_BUCKET_NAME_PREFIX) && key) {
    return `${ORG_BUCKETS_MOUNT}/${bucket}/${key}`;
  }
  // Successful jobs write under dps_output, failed (triaged) jobs under triaged_job
  if (key.includes('dps_output')) {
    return 'my-private-bucket/' + key.slice(key.indexOf('dps_output'));
  }
  if (key.includes('triaged_job')) {
    return 'triaged-jobs/' + key.slice(key.indexOf('triaged_job') + 'triaged_job/'.length);
  }
  return undefined;
};

// Request body fields for a custom output location. A prefix is only sent with a bucket.
export const getOutputTargetParams = (
  bucket: string,
  prefix: string
): { output_bucket?: string; output_prefix?: string } => {
  const outputBucket = bucket.trim();
  const outputPrefix = prefix.trim();
  if (!outputBucket) {
    return {};
  }
  return outputPrefix
    ? { output_bucket: outputBucket, output_prefix: outputPrefix }
    : { output_bucket: outputBucket };
};
