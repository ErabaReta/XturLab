/** Where the camera looks, in the observer's horizontal frame. */
export interface CameraState {
  /** View direction azimuth, from true north eastward. */
  azRad: number;
  /** View direction altitude above the horizon. */
  altRad: number;
  /** Vertical field of view. */
  fovRad: number;
}
