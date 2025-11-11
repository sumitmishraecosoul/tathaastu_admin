"use client";

import { useState } from "react";
import { X, Save, FileText, XCircle, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ClientInfo {
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  placeOfBirth: string;
  timeOfBirth: string;
}

interface QueryInfo {
  queryType: string;
  question: string;
  date: string;
}

interface SolutionInfo {
  recommendations: string;
  notes: string;
}

interface KundliHouse {
  houseNumber: number;
  houseName: string;
  planets: string[]; // Changed from star to planets array
}

interface PPTData {
  clientInfo: ClientInfo;
  queryInfo: QueryInfo;
  solutionInfo: SolutionInfo;
  kundliHouses: KundliHouse[];
}

interface PPTBuilderProps {
  query: {
    id: string;
    clientName: string;
    queryType: string;
    date: string;
    clientEmail?: string;
  };
  onClose: () => void;
  onSave: (data: PPTData, status: "draft" | "completed") => void;
}

const houseNames = [
  "1st House - Ascendant (Lagna)",
  "2nd House - Wealth (Dhana)",
  "3rd House - Siblings (Sahaja)",
  "4th House - Home (Sukha)",
  "5th House - Children (Putra)",
  "6th House - Health (Ari)",
  "7th House - Marriage (Kalatra)",
  "8th House - Longevity (Ayush)",
  "9th House - Fortune (Bhagya)",
  "10th House - Career (Karma)",
  "11th House - Gains (Labha)",
  "12th House - Losses (Vyaya)",
];

const planets = [
  "Sun (Surya)",
  "Moon (Chandra)",
  "Mars (Mangal)",
  "Mercury (Budh)",
  "Jupiter (Guru)",
  "Venus (Shukra)",
  "Saturn (Shani)",
  "Rahu (North Node)",
  "Ketu (South Node)",
];

export default function PPTBuilder({ query, onClose, onSave }: PPTBuilderProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pptData, setPPTData] = useState<PPTData>({
    clientInfo: {
      name: query.clientName,
      email: query.clientEmail || "",
      phone: "",
      dateOfBirth: "",
      placeOfBirth: "",
      timeOfBirth: "",
    },
    queryInfo: {
      queryType: query.queryType,
      question: "",
      date: query.date,
    },
    solutionInfo: {
      recommendations: "",
      notes: "",
    },
    kundliHouses: houseNames.map((name, index) => ({
      houseNumber: index + 1,
      houseName: name,
      planets: [],
    })),
  });

  const totalPages = 6;

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleKundliHouseChange = (houseNumber: number, planet: string, isAdding: boolean) => {
    setPPTData({
      ...pptData,
      kundliHouses: pptData.kundliHouses.map((house) => {
        if (house.houseNumber === houseNumber) {
          if (isAdding) {
            // Add planet if not already present
            return { ...house, planets: [...house.planets, planet] };
          } else {
            // Remove planet
            return { ...house, planets: house.planets.filter((p) => p !== planet) };
          }
        }
        return house;
      }),
    });
  };

  // Get available planets for a house (exclude planets already selected in other houses)
  const getAvailablePlanets = (houseNumber: number) => {
    const selectedPlanets = pptData.kundliHouses
      .filter((h) => h.houseNumber !== houseNumber)
      .flatMap((h) => h.planets);
    return planets.filter((planet) => !selectedPlanets.includes(planet));
  };

  const handleSave = (status: "draft" | "completed") => {
    onSave(pptData, status);
    if (status === "completed") {
      alert(`Solution saved and will be sent to ${pptData.clientInfo.email || query.clientEmail || "client's email"}`);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white p-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">PPT Solution Builder</h2>
            <p className="text-sm text-white/80">Query: {query.id} - {query.clientName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Page Indicator */}
        <div className="bg-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {[1, 2, 3, 4, 5, 6].map((page) => (
              <div
                key={page}
                className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold transition-colors text-xs ${
                  currentPage === page
                    ? "bg-spiritual-purple text-white"
                    : currentPage > page
                    ? "bg-green-500 text-white"
                    : "bg-gray-300 text-gray-600"
                }`}
                title={
                  page === 1 ? "Client Info" :
                  page === 2 ? "Client Query" :
                  page === 3 ? "Solution" :
                  page === 4 ? "Kundli Houses" :
                  page === 5 ? "Kundli Chart" :
                  "PPT Preview"
                }
              >
                {page}
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {currentPage === 1 && (
              <motion.div
                key="page1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Page 1: Client Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Client Name</label>
                    <input
                      type="text"
                      value={pptData.clientInfo.name}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, name: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={pptData.clientInfo.email}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, email: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={pptData.clientInfo.phone}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, phone: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                    <input
                      type="date"
                      value={pptData.clientInfo.dateOfBirth}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, dateOfBirth: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Place of Birth</label>
                    <input
                      type="text"
                      value={pptData.clientInfo.placeOfBirth}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, placeOfBirth: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Time of Birth</label>
                    <input
                      type="time"
                      value={pptData.clientInfo.timeOfBirth}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          clientInfo: { ...pptData.clientInfo, timeOfBirth: e.target.value },
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentPage === 2 && (
              <motion.div
                key="page2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Page 2: Client Query</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Query Type</label>
                    <input
                      type="text"
                      value={pptData.queryInfo.queryType}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Query Date</label>
                    <input
                      type="date"
                      value={pptData.queryInfo.date}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Client Question/Query</label>
                    <textarea
                      value={pptData.queryInfo.question}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          queryInfo: { ...pptData.queryInfo, question: e.target.value },
                        })
                      }
                      rows={8}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                      placeholder="Enter the client's question or query details..."
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentPage === 3 && (
              <motion.div
                key="page3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Page 3: Solution & Recommendations</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Recommendations</label>
                    <textarea
                      value={pptData.solutionInfo.recommendations}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          solutionInfo: { ...pptData.solutionInfo, recommendations: e.target.value },
                        })
                      }
                      rows={10}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                      placeholder="Enter your recommendations and solutions for the client..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Additional Notes</label>
                    <textarea
                      value={pptData.solutionInfo.notes}
                      onChange={(e) =>
                        setPPTData({
                          ...pptData,
                          solutionInfo: { ...pptData.solutionInfo, notes: e.target.value },
                        })
                      }
                      rows={6}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
                      placeholder="Any additional notes or observations..."
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentPage === 4 && (
              <motion.div
                key="page4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Page 4: Twelve Houses of Kundli</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Select planets for each house. You can select multiple planets per house. Once a planet is selected in one house, it won't be available in other houses.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pptData.kundliHouses.map((house) => {
                    const availablePlanets = getAvailablePlanets(house.houseNumber);
                    
                    return (
                      <div
                        key={house.houseNumber}
                        className="border border-gray-300 rounded-lg p-4 hover:bg-spiritual-lightGold transition-colors"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Star className="w-5 h-5 text-spiritual-gold" />
                            <span className="font-semibold text-gray-800">{house.houseName}</span>
                          </div>
                        </div>
                        
                        {/* Selected Planets Display */}
                        {house.planets.length > 0 && (
                          <div className="mb-3 flex flex-wrap gap-2">
                            {house.planets.map((planet) => (
                              <span
                                key={planet}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white text-xs rounded-full"
                              >
                                {planet.split(" (")[0]}
                                <button
                                  onClick={() => handleKundliHouseChange(house.houseNumber, planet, false)}
                                  className="hover:bg-white/20 rounded-full p-0.5"
                                  title="Remove"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Add Planet Dropdown */}
                        {availablePlanets.length > 0 ? (
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleKundliHouseChange(house.houseNumber, e.target.value, true);
                                e.target.value = "";
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none text-sm"
                          >
                            <option value="">Add Planet</option>
                            {availablePlanets.map((planet) => (
                              <option key={planet} value={planet}>
                                {planet}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 text-sm text-center">
                            {house.planets.length > 0 ? "All planets assigned" : "No planets available"}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {currentPage === 5 && (
              <motion.div
                key="page5"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-semibold text-gray-800 mb-4">Page 5: Kundli Chart Visualization</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Visual representation of the Twelve Houses with their assigned stars.
                </p>
                
                {/* Kundli Chart - Grid Layout */}
                <div className="bg-gradient-to-br from-spiritual-lightGold to-white rounded-xl p-8 border-2 border-spiritual-gold">
                  <div className="grid grid-cols-6 gap-2 max-w-3xl mx-auto">
                    {/* Row 1: Houses 9, 10, 11, 12 */}
                    <div className="col-span-1"></div>
                    {[9, 10, 11, 12].map((num) => {
                      const house = pptData.kundliHouses.find((h) => h.houseNumber === num);
                      return (
                        <div
                          key={num}
                          className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                            house?.planets && house.planets.length > 0
                              ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                              : "bg-white border-gray-300"
                          }`}
                        >
                          <div className="text-xs font-bold mb-1">{num}</div>
                          <div className="text-[9px] font-medium mb-1 leading-tight">
                            {house?.houseName.split(" - ")[1] || `H${num}`}
                          </div>
                          {house?.planets && house.planets.length > 0 ? (
                            <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                              {house.planets.map((planet, idx) => (
                                <div key={idx}>{planet.split(" (")[0]}</div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[8px] text-gray-400 mt-1">-</div>
                          )}
                        </div>
                      );
                    })}
                    <div className="col-span-1"></div>

                    {/* Row 2: House 8 */}
                    {(() => {
                      const house = pptData.kundliHouses.find((h) => h.houseNumber === 8);
                      return (
                        <>
                          <div className="col-span-1"></div>
                          <div
                            className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                              house?.planets && house.planets.length > 0
                                ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                                : "bg-white border-gray-300"
                            }`}
                          >
                            <div className="text-xs font-bold mb-1">8</div>
                            <div className="text-[9px] font-medium mb-1 leading-tight">
                              {house?.houseName.split(" - ")[1] || "H8"}
                            </div>
                            {house?.planets && house.planets.length > 0 ? (
                              <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                                {house.planets.map((planet, idx) => (
                                  <div key={idx}>{planet.split(" (")[0]}</div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[8px] text-gray-400 mt-1">-</div>
                            )}
                          </div>
                          {/* Empty space for center */}
                          <div className="col-span-2"></div>
                          {/* House 1 */}
                          {(() => {
                            const house1 = pptData.kundliHouses.find((h) => h.houseNumber === 1);
                            return (
                              <div
                                className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                                  house1?.planets && house1.planets.length > 0
                                    ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                                    : "bg-white border-gray-300"
                                }`}
                              >
                                <div className="text-xs font-bold mb-1">1</div>
                                <div className="text-[9px] font-medium mb-1 leading-tight">
                                  {house1?.houseName.split(" - ")[1] || "H1"}
                                </div>
                                {house1?.planets && house1.planets.length > 0 ? (
                                  <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                                    {house1.planets.map((planet, idx) => (
                                      <div key={idx}>{planet.split(" (")[0]}</div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-[8px] text-gray-400 mt-1">-</div>
                                )}
                              </div>
                            );
                          })()}
                          <div className="col-span-1"></div>
                        </>
                      );
                    })()}

                    {/* Row 3: House 7 */}
                    {(() => {
                      const house = pptData.kundliHouses.find((h) => h.houseNumber === 7);
                      return (
                        <>
                          <div className="col-span-1"></div>
                          <div
                            className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                              house?.planets && house.planets.length > 0
                                ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                                : "bg-white border-gray-300"
                            }`}
                          >
                            <div className="text-xs font-bold mb-1">7</div>
                            <div className="text-[9px] font-medium mb-1 leading-tight">
                              {house?.houseName.split(" - ")[1] || "H7"}
                            </div>
                            {house?.planets && house.planets.length > 0 ? (
                              <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                                {house.planets.map((planet, idx) => (
                                  <div key={idx}>{planet.split(" (")[0]}</div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[8px] text-gray-400 mt-1">-</div>
                            )}
                          </div>
                          {/* Empty space for center */}
                          <div className="col-span-2"></div>
                          {/* House 2 */}
                          {(() => {
                            const house2 = pptData.kundliHouses.find((h) => h.houseNumber === 2);
                            return (
                              <div
                                className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                                  house2?.planets && house2.planets.length > 0
                                    ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                                    : "bg-white border-gray-300"
                                }`}
                              >
                                <div className="text-xs font-bold mb-1">2</div>
                                <div className="text-[9px] font-medium mb-1 leading-tight">
                                  {house2?.houseName.split(" - ")[1] || "H2"}
                                </div>
                                {house2?.planets && house2.planets.length > 0 ? (
                                  <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                                    {house2.planets.map((planet, idx) => (
                                      <div key={idx}>{planet.split(" (")[0]}</div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-[8px] text-gray-400 mt-1">-</div>
                                )}
                              </div>
                            );
                          })()}
                          <div className="col-span-1"></div>
                        </>
                      );
                    })()}

                    {/* Row 4: Houses 6, 5, 4, 3 */}
                    <div className="col-span-1"></div>
                    {[6, 5, 4, 3].reverse().map((num) => {
                      const house = pptData.kundliHouses.find((h) => h.houseNumber === num);
                      return (
                        <div
                          key={num}
                          className={`aspect-square border-2 rounded-lg p-2 flex flex-col items-center justify-center text-center ${
                            house?.planets && house.planets.length > 0
                              ? "bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple text-white border-spiritual-gold"
                              : "bg-white border-gray-300"
                          }`}
                        >
                          <div className="text-xs font-bold mb-1">{num}</div>
                          <div className="text-[9px] font-medium mb-1 leading-tight">
                            {house?.houseName.split(" - ")[1] || `H${num}`}
                          </div>
                          {house?.planets && house.planets.length > 0 ? (
                            <div className="text-[7px] mt-1 leading-tight space-y-0.5">
                              {house.planets.map((planet, idx) => (
                                <div key={idx}>{planet.split(" (")[0]}</div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[8px] text-gray-400 mt-1">-</div>
                          )}
                        </div>
                      );
                    })}
                    <div className="col-span-1"></div>
                  </div>
                </div>

                {/* Legend */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">Legend</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-gradient-to-br from-spiritual-purple to-spiritual-darkPurple rounded border border-spiritual-gold"></div>
                      <span>House with Planet(s)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-white border-2 border-gray-300 rounded"></div>
                      <span>Empty House</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-300">
                    <p className="text-xs text-gray-600">
                      <strong>Note:</strong> Multiple planets can be assigned to a single house. Each planet can only be assigned to one house.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {currentPage === 6 && (
              <motion.div
                key="page6"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-6"
              >
                <h3 className="text-2xl font-bold text-gray-800 mb-2">PPT Preview</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Review the complete solution before saving. All pages will be included in the final PPT.
                </p>

                {/* Page 1 Preview */}
                <div className="border-2 border-gray-200 rounded-lg p-6 bg-white shadow-md">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                    <div className="w-8 h-8 bg-spiritual-purple text-white rounded-full flex items-center justify-center font-bold">1</div>
                    <h4 className="text-lg font-semibold text-gray-800">Client Information</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">Name:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.name || "N/A"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Email:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.email || "N/A"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Phone:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.phone || "N/A"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">DOB:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.dateOfBirth || "N/A"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Place:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.placeOfBirth || "N/A"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Time:</span>{" "}
                      <span className="text-gray-800">{pptData.clientInfo.timeOfBirth || "N/A"}</span>
                    </div>
                  </div>
                </div>

                {/* Page 2 Preview */}
                <div className="border-2 border-gray-200 rounded-lg p-6 bg-white shadow-md">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                    <div className="w-8 h-8 bg-spiritual-purple text-white rounded-full flex items-center justify-center font-bold">2</div>
                    <h4 className="text-lg font-semibold text-gray-800">Client Query</h4>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">Query Type:</span>{" "}
                      <span className="text-gray-800">{pptData.queryInfo.queryType}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Date:</span>{" "}
                      <span className="text-gray-800">{pptData.queryInfo.date}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">Question:</span>
                      <p className="text-gray-800 mt-1 bg-gray-50 p-3 rounded">
                        {pptData.queryInfo.question || "No question entered"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Page 3 Preview */}
                <div className="border-2 border-gray-200 rounded-lg p-6 bg-white shadow-md">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                    <div className="w-8 h-8 bg-spiritual-purple text-white rounded-full flex items-center justify-center font-bold">3</div>
                    <h4 className="text-lg font-semibold text-gray-800">Solution & Recommendations</h4>
                  </div>
                  <div className="space-y-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">Recommendations:</span>
                      <p className="text-gray-800 mt-2 bg-gray-50 p-3 rounded whitespace-pre-wrap">
                        {pptData.solutionInfo.recommendations || "No recommendations entered"}
                      </p>
                    </div>
                    {pptData.solutionInfo.notes && (
                      <div>
                        <span className="font-medium text-gray-600">Additional Notes:</span>
                        <p className="text-gray-800 mt-2 bg-gray-50 p-3 rounded whitespace-pre-wrap">
                          {pptData.solutionInfo.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Page 4 Preview */}
                <div className="border-2 border-gray-200 rounded-lg p-6 bg-white shadow-md">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                    <div className="w-8 h-8 bg-spiritual-purple text-white rounded-full flex items-center justify-center font-bold">4</div>
                    <h4 className="text-lg font-semibold text-gray-800">Twelve Houses of Kundli</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-4">
                    {pptData.kundliHouses.map((house) => (
                      <div
                        key={house.houseNumber}
                        className={`p-3 rounded-lg border-2 ${
                          house.planets && house.planets.length > 0
                            ? "bg-gradient-to-r from-spiritual-lightGold to-white border-spiritual-gold"
                            : "bg-gray-50 border-gray-200"
                        }`}
                      >
                        <div className="font-semibold text-gray-800">{house.houseName}</div>
                        <div className="text-gray-600 mt-1">
                          {house.planets && house.planets.length > 0 ? (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {house.planets.map((planet, idx) => (
                                <span
                                  key={idx}
                                  className="inline-block px-2 py-1 bg-spiritual-purple text-white text-xs rounded"
                                >
                                  {planet}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">No planets assigned</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-800">
                      <strong>Note:</strong> A visual Kundli chart will be included in the PPT showing the layout of all 12 houses with their assigned planets.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-100 px-6 py-4 flex justify-between items-center border-t">
          <div className="flex gap-2">
            <button
              onClick={() => handleSave("draft")}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Save Draft
            </button>
            <button
              onClick={() => handleSave("completed")}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-semibold hover:shadow-lg transition-shadow flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save & Send
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrevious}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              onClick={handleNext}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white rounded-lg font-semibold hover:shadow-lg transition-shadow disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-red-300 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

