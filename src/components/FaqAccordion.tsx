import React, { useState } from "react";
import { FAQ_ITEMS } from "../shared/siteConfig.ts";

export function FaqAccordion() {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    [FAQ_ITEMS[0].id]: true,
  });

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="sentinel-accordion-list">
      {FAQ_ITEMS.map((item) => {
        const isOpen = Boolean(openIds[item.id]);
        const panelId = `${item.id}-panel`;
        const triggerId = `${item.id}-trigger`;
        return (
          <div className="sentinel-accordion-item" key={item.id}>
            <h3 className="sentinel-accordion-heading">
              <button
                id={triggerId}
                type="button"
                className="sentinel-accordion-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
              >
                <span>{item.question}</span>
                <span className="sentinel-accordion-chevron" aria-hidden="true">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="sentinel-accordion-panel"
            >
              <p className="sentinel-lesson-body">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
