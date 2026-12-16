import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

export default function BlurText({
  text = "",
  className = "",
  id,
  as: TextElement = "p",
  trigger = "view",
  delay = 50,
  stepDuration = 0.35,
  blur = 10,
  distance = 50,
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(trigger === "load");
  const words = text.split(" ");

  useEffect(() => {
    if (trigger !== "view" || !ref.current) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "-100px" },
    );

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [trigger]);

  return (
    <TextElement
      ref={ref}
      className={className}
      id={id}
      style={{ display: "flex", flexWrap: "wrap" }}
    >
      <span className="visually-hidden">{text}</span>
      {words.map((word, index) => (
        <motion.span
          aria-hidden="true"
          key={`${word}-${index}`}
          initial={{ opacity: 0, filter: `blur(${blur}px)`, y: distance }}
          animate={
            visible
              ? { opacity: 1, filter: "blur(0px)", y: 0 }
              : { opacity: 0, filter: `blur(${blur}px)`, y: distance }
          }
          transition={{
            duration: stepDuration,
            delay: index * Math.max(delay, 0) / 1000,
            ease: [0.33, 1, 0.68, 1],
          }}
          style={{ display: "inline-flex", marginRight: "0.25em" }}
        >
          {word}
        </motion.span>
      ))}
    </TextElement>
  );
}
