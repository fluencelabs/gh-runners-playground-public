'use strict';

/** Picks the label for a replica, wrapping around at the end of the list. */
function pickLabel(labels, index) {
  if (labels.length === 0) throw new Error('labels must not be empty');
  return labels[index % labels.length];
}

module.exports = { pickLabel };
