# Event community communication: design notes

**Status:** Deferred. The communication design has not been chosen or implemented.

## Goal

An attendee opens an event community page, explores a graph of checked-in attendees grouped by shared interests, and sees how well each community matches their interests. They can identify people in a community and arrange to meet an individual or a group at a location within the event.

The original story proposed a community chat room. The open product question is which communication experience best helps attendees actually meet, without introducing unnecessary infrastructure or keeping event-specific data indefinitely.

## Current design direction

- Keep the set of communities stable for the duration of an event. Attendees can explore and move between communities rather than creating new ones whenever interests or attendance change.
- Community discovery and matching can be calculated by backend services. A Leiden run is one possible way to form the initial groups, but when communities are created, how they are named, and whether predefined interests are a better fit are still open.
- A stable community communication space needs an identity that lasts while attendees use it. This does not necessarily mean all calculated community data or community membership needs a permanent database table.
- PostgreSQL is the intended source of truth for application data. Computed graph results may be cached, but a local cache can be lost on restart or differ between backend instances; decide whether the experience needs a shared cache or stored snapshot.
- User profiles and interests are intended to persist. Check-ins and communication data may only be useful during an event and for a short period afterwards. The retention period, whether to retain attendance history, and cleanup mechanism remain undecided.

Stable communities simplify the earlier concern that repeated Leiden runs could split or merge communities and disrupt conversations. They introduce other questions: how new attendees are matched to existing communities, how interest changes affect recommendations, and how to handle attendees with no strong match or graph connections.

## Communication options under consideration

### 1. Community message board

Each community has a board where an attendee can post a group meetup invitation or tag a particular attendee. Optional replies or threads let people coordinate around a post.

- **Strengths:** Supports both group discovery and person-to-person invitations. Separate threads can keep multiple meetup plans understandable without requiring everyone to be online at once.
- **Tradeoffs:** A tagged conversation is visible to people who can access the board; tagging alone does not ensure the recipient sees it. Decide whether alerts are needed, whether replies are in scope, and who can read or post.
- **Potential data:** An event-scoped board identity and posts, with a relationship for replies if supported. Membership records are needed only if the chosen access rules require them.

### 2. Community chat room

Each community has a room where attendees exchange messages and arrange meetups in a shared stream.

- **Strengths:** Familiar and convenient for quick, real-time coordination among active attendees.
- **Tradeoffs:** Multiple conversations can become mixed together, and older invitations can be hard to find. Restricted rooms require a way to record and enforce access; live delivery adds operational work.
- **Potential data:** An event-scoped room identity and messages, plus membership if only people who explicitly join can read and write.

### 3. One-to-one messaging

Two attendees communicate in a private conversation after discovering each other through the event or community graph.

- **Strengths:** Useful for private coordination between two people.
- **Tradeoffs:** Does not by itself support discovering or organizing a group meetup. It also raises questions about unwanted messages, blocking, and who can initiate contact. End-to-end encryption, if desired, is a separate technical decision and is not implied by private messaging.
- **Potential data:** A conversation identity, its participants, and messages, with event scope and retention rules to be decided.

The message board with optional replies was suggested as a promising MVP because it supports individual invitations and group meetups. **It is a recommendation, not a final decision.** Chat or direct messaging could be added later if the use case warrants them.

## Storage, delivery, and access

- A board, chat, or timeline is primarily a product and interaction choice. Each can store one copy of an item and retrieve it on demand; the label alone does not determine fan-out or scaling costs.
- On-demand reads avoid maintaining a separate copy of every post in every attendee's feed. Serving many readers and delivering live updates still incur work per request or recipient. Measure actual usage before adding caching or distribution mechanisms.
- If each fixed community has its own board or room, its communication space needs a stable identity for the event. Alternatively, an event-wide feed or interest-based boards could serve multiple communities, without one communication space per Leiden cluster.
- Decide who can discover, read, write, reply, tag, edit, and delete. If explicit joining controls access, store and enforce that membership. Supabase row-level security can enforce the chosen database policies; backend credentials that bypass RLS require separate authorization checks. See [auth and data access action items](AUTH_ACTION_ITEMS.md).
- Decide how meeting locations and other attendee information are exposed, and what happens to communication data when the event ends.

## Earlier alternatives considered

- **Community or event timeline:** Posts and optional replies, displayed as a stream. An event-wide timeline with interest tags avoids attaching posts to a changing calculated cluster; a per-community timeline still needs a stable identity.
- **Structured meetup announcements:** Event-scoped records with fields such as location, time, interests, and status. They support several independent meetups and can be shown to relevant communities without moving records when graph results change.
- **LLM "hive mind":** Attendees submit message items; an LLM uses cached context to answer where people are meeting. This may make information easier to discover, but introduces context retention, staleness, ambiguity, untrusted-input, and model-cost concerns. It could later summarize stored posts or announcements rather than act as the sole source of truth.
- **Separate chat service:** A possible implementation of chat, but not required for an MVP. It adds another system to operate and secure.

## Decisions to revisit

- [ ] Choose the communication experience and whether it includes threads or private conversations.
- [ ] Decide how and when the event's stable communities are created, named, and presented.
- [ ] Decide how attendees move between communities and how recommendations respond to new check-ins or changed interests.
- [ ] Decide who can access communication spaces and how mentions or notifications work.
- [ ] Define retention and cleanup for check-ins, posts, messages, and other event-specific data.
- [ ] Choose how computed graph results are shared or reconstructed after a restart.
