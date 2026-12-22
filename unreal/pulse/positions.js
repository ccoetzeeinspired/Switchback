  function visible(s, d, lead = 0) {
    if (!s) return [];
    // Keep identities in roster order. Predict presentation only, never rewrite race state.
    const t = cap(lead,0,.16);
    return s.field.filter(b=>b.finish===null).map(b=>({
      id:b.id, color:b.color, d:b.x+b.v*t, lane:b.lane, rpm:b.rpm, speed:b.v
    })).filter(b=>b.d>=0 && b.d>=d-5 && b.d<=d+130 && b.d<s.route.len);
  }
