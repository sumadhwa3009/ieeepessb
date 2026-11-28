import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import styles from "../styles/Gallery.module.css";

const getCategoryFromFolder = (assetFolder) => {
    const parts = assetFolder?.split("/");
    return parts?.[1] || "uncategorized";
};

const normalizeCategory = (value) =>
    decodeURIComponent(value || "")
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

export default function Gallery() {
    const [images, setImages] = useState([]);
    const [activeCategory, setActiveCategory] = useState("All");
    const [currentIndex, setCurrentIndex] = useState(null);
    const [isZoomed, setIsZoomed] = useState(false);
    const [galleryFallback, setGalleryFallback] = useState(false);
    const [searchParams] = useSearchParams();

    const handleNext = () => {
        setIsZoomed(false);
        setCurrentIndex((prev) => (prev + 1) % filteredImages.length);
    };

    const handlePrev = () => {
        setIsZoomed(false);
        setCurrentIndex((prev) =>
            prev === 0 ? filteredImages.length - 1 : prev - 1
        );
    };

    let touchStartX = 0;

    const handleTouchStart = (e) => {
        touchStartX = e.touches[0].clientX;
    };

    const handleTouchEnd = (e) => {
        const touchEndX = e.changedTouches[0].clientX;

        if (touchStartX - touchEndX > 50) {
            handleNext();
        }

        if (touchEndX - touchStartX > 50) {
            handlePrev();
        }
    };

    useEffect(() => {
        document.title = "Gallery | IEEE PES BMSIT&M";
    }, []);

    useEffect(() => {
        fetch("https://ieeepessb-gallery.onrender.com/gallery")
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`Gallery request failed: ${res.status}`);
                }
                return res.json();
            })
            .then((data) => setImages(data))
            .catch((err) => console.error(err));
    }, []);

    useEffect(() => {
        if (currentIndex !== null) {
            const previousOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            return () => {
                document.body.style.overflow = previousOverflow;
            };
        }

        return undefined;
    }, [currentIndex]);

    const categories = useMemo(
        () => [
            "All",
            ...new Set(
                images
                    .map((img) => getCategoryFromFolder(img.asset_folder))
                    .filter((cat) => cat !== "uncategorized")
            ),
        ],
        [images]
    );

    useEffect(() => {
        const requestedEvent = searchParams.get("event");
        if (!requestedEvent || categories.length <= 1) {
            setGalleryFallback(false);
            return;
        }

        const requestedCategory = normalizeCategory(requestedEvent);
        const matchingCategory = categories.find(
            (category) => normalizeCategory(category) === requestedCategory
        );

        if (matchingCategory) {
            setActiveCategory(matchingCategory);
            setGalleryFallback(false);
        } else {
            // Some events do not yet have a dedicated Cloudinary folder.
            // In that case, deliberately fall back to the complete gallery.
            setActiveCategory("All");
            setGalleryFallback(true);
        }
    }, [categories, searchParams]);

    useEffect(() => {
        setCurrentIndex(null);
        setIsZoomed(false);
    }, [activeCategory]);

    const filteredImages =
        activeCategory === "All"
            ? images
            : images.filter(
                (img) => getCategoryFromFolder(img.asset_folder) === activeCategory
            );

    return (
        <main>
            <section className="hero small-hero">
                <h1>Gallery</h1>
                <p>Moments captured from our events</p>
            </section>

            <section className={styles.section}>
                <div className={styles.filters}>
                    {categories.map((cat, i) => (
                        <button
                            key={i}
                            onClick={() => setActiveCategory(cat)}
                            className={`${styles.filterBtn} ${activeCategory === cat ? styles.active : ""
                                }`}
                        >
                            {(cat || "unknown")
                                .replace(/-/g, " ")
                                .replace(/\b\w/g, (c) => c.toUpperCase())}
                        </button>
                    ))}
                </div>

                {galleryFallback && (
                    <div className={styles.fallbackNotice} role="status">
                        <strong>Showing all event moments</strong>
                        <span>
                            A dedicated album for this event is not available yet, so the complete gallery is shown instead.
                        </span>
                    </div>
                )}

                <div className={styles.instructionsBox}>
                    <p className={styles.instructions}>
                        Click on any image to preview. Tap again to zoom and explore details. Tap outside the image to exit preview.
                    </p>
                </div>

                <div className={styles.grid}>
                    {filteredImages.map((img, i) => (
                        <div
                            key={i}
                            className={styles.card}
                            onClick={() => setCurrentIndex(i)}
                        >
                            <img
                                loading="lazy"
                                src={`https://res.cloudinary.com/pes-ieee-bmsit/image/upload/f_jpg,q_auto,w_800/${img.public_id}`}
                                alt="gallery"
                            />
                        </div>
                    ))}
                </div>
            </section>

            {currentIndex !== null && filteredImages[currentIndex] && (
                <div
                    className={styles.lightbox}
                    onClick={() => setCurrentIndex(null)}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    {currentIndex > 0 && (
                        <button
                            className={`${styles.navBtn} ${styles.left}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsZoomed(false);
                                handlePrev();
                            }}
                        >
                            ❮
                        </button>
                    )}

                    <img
                        src={`https://res.cloudinary.com/pes-ieee-bmsit/image/upload/f_auto,q_auto,w_1200/${filteredImages[currentIndex].public_id}`}
                        className={`${styles.zoomImage} ${isZoomed ? styles.zoomed : ""}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsZoomed(!isZoomed);
                        }}
                        alt="Event gallery preview"
                    />

                    {currentIndex < filteredImages.length - 1 && (
                        <button
                            className={`${styles.navBtn} ${styles.right}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsZoomed(false);
                                handleNext();
                            }}
                        >
                            ❯
                        </button>
                    )}
                </div>
            )}
        </main>
    );
}
