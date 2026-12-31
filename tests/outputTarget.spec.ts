import { test, expect } from '@playwright/test';
import {
  getOutputS3Uri,
  getOutputTargetParams,
  getOutputWorkspacePath,
} from '../src/utils/outputTarget';

const s3 = (path: string) => `s3://s3-us-west-2.amazonaws.com:80/${path}`;
const output = (path: string) => ({
  links: [{ href: 'https://example.test' }, { href: s3(path) }],
});

test.describe('getOutputWorkspacePath', () => {
  test('prefers the path from the API', () => {
    const result = { ...output('maap-ops-workspace/me/dps_output/a'), workspace_path: 'x/y' };
    expect(getOutputWorkspacePath(result)).toBe('x/y');
  });

  test('returns nothing when the API reports no workspace folder', () => {
    const result = { ...output('maap-ops-workspace/me/dps_output/a'), workspace_path: null };
    expect(getOutputWorkspacePath(result)).toBeUndefined();
    expect(getOutputS3Uri(result)).toBe(s3('maap-ops-workspace/me/dps_output/a'));
  });

  test('maps the default bucket to the private mount', () => {
    expect(getOutputWorkspacePath(output('maap-ops-workspace/me/dps_output/a'))).toBe(
      'my-private-bucket/dps_output/a'
    );
  });

  test('maps an org bucket to the team mount', () => {
    expect(getOutputWorkspacePath(output('nasa-maap-team/me/dps_output/a'))).toBe(
      'my-team-buckets/nasa-maap-team/me/dps_output/a'
    );
  });

  test('maps a triaged job', () => {
    expect(getOutputWorkspacePath(output('maap-ops-workspace/dataset/triaged_job/me/a'))).toBe(
      'triaged-jobs/me/a'
    );
  });

  test('handles missing and unrecognized paths', () => {
    expect(getOutputWorkspacePath({})).toBeUndefined();
    expect(getOutputWorkspacePath(output('some-bucket/elsewhere'))).toBeUndefined();
  });
});

test.describe('getOutputTargetParams', () => {
  test('sends nothing without a bucket', () => {
    expect(getOutputTargetParams('  ', 'team')).toEqual({});
  });

  test('sends the bucket, and the prefix only when set', () => {
    expect(getOutputTargetParams(' b ', '')).toEqual({ output_bucket: 'b' });
    expect(getOutputTargetParams('b', 'p')).toEqual({ output_bucket: 'b', output_prefix: 'p' });
  });
});
