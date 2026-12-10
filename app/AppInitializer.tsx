"use client";

import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { fetchDataFromApi } from "@/utils/api";
import { getApiConfiguration, getGenres } from "@/store/homeSlice";

export default function AppInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchApiConfig = async () => {
      try {
        const res = await fetchDataFromApi("/configuration");
        if (!res?.images?.secure_base_url) throw new Error("TMDB image configuration was not returned");
        const url = {
          backdrop: res.images.secure_base_url + "original",
          poster: res.images.secure_base_url + "original",
          profile: res.images.secure_base_url + "original",
        };
        dispatch(getApiConfiguration(url));
      } catch (error) {
        // Configuration is optional only in the sense that the UI can render
        // an honest failure state; never synthesize TMDB image URLs/data here.
        console.error("Failed to load TMDB image configuration:", error);
      }
    };

    const genresCall = async () => {
      let promises: any[] = [];
      let endPoints = ["tv", "movie"];
      let allGenres: any = {};

      endPoints.forEach((url) => {
        promises.push(fetchDataFromApi(`/genre/${url}/list`));
      });

      try {
        const data = await Promise.all(promises);
        data.forEach(({ genres }) => {
          (genres || []).forEach((item: any) => (allGenres[item.id] = item));
        });
        dispatch(getGenres(allGenres));
      } catch (error) {
        // The shell stays usable, but genre-powered discovery remains empty
        // rather than pretending a successful empty response came back.
        console.error("Failed to load TMDB genres:", error);
      }
    };

    fetchApiConfig();
    genresCall();
  }, [dispatch]);

  return <>{children}</>;
}
