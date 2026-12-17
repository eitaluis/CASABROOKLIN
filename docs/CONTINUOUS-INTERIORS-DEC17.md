# Great Hall, Training and the bedroom annex

- The real geometry is warmed in incremental batches, not synchronously in a normal walk or menu shortcut. Recovery and the diagnostic `roomWarmup=0` retain the original fallbacks.
- Hall/Training and Hall/annex are keyed to the camera seeing the actual door aperture, not a player-distance threshold. The loaded adjacent geometry is drawn without its local lights or gameplay simulation. Museum GLBs are still deferred and exterior flight takes priority over interior warming.
- The training surface shader is installed when geometry is built and keeps one program key through entry/exit. The connected house keeps a single adaptive rendering profile.
- Carter climbs two flights of the existing Great Hall stairs, follows the east sign and passes a level annex sill. Carter’s existing suite/deck, Sadie’s room and both guest rooms are physically connected. Each named secondary door swings into the room, makes an existing wood-door sound and can be opened/closed with interaction; a closing guard keeps it from closing on Carter.

Material decisions: in *The Red Pyramid*, Chapter 5, the external dock stair is metal; the mansion exterior is limestone and steel, and the Great Room has carved stone columns and a cedar ceiling. The black marble is specifically Thoth’s statue, not a confirmed stair or floor finish. Chapter 6 has Carter walk past multiple unoccupied bedrooms; the exact annex plan and internal stair material are an adaptation, not a canonical blueprint. *The Throne of Fire*, Chapter 5, explicitly describes hardwood in Training. This patch retains existing dressed limestone slabs and hardwood rather than inventing polished marble or importing new furniture/materials.

Author's book references: https://rickriordan.com/book/the-red-pyramid/ and https://rickriordan.com/book/the-throne-of-fire/
