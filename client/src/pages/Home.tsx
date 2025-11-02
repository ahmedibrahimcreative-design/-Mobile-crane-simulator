import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, AlertTriangle, Construction } from "lucide-react";
import { useState, useMemo } from "react";

type UnitSystem = 'imperial' | 'metric';

export default function Home() {
  // Unit system toggle
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('imperial');
  
  // Crane configuration parameters (stored in imperial, converted for display)
  const [boomLength, setBoomLength] = useState([50]); // feet
  const [radius, setRadius] = useState([25]); // feet
  const [loadWeight, setLoadWeight] = useState([15000]); // lbs
  const [outriggerPosition, setOutriggerPosition] = useState<'retracted' | 'intermediate' | 'extended'>('extended');
  const [jibStowed, setJibStowed] = useState(true);

  // Conversion functions
  const ftToM = (ft: number) => (ft * 0.3048).toFixed(1);
  const lbsToKg = (lbs: number) => (lbs * 0.453592).toFixed(0);
  const lbsToTonnes = (lbs: number) => (lbs * 0.000453592).toFixed(2);

  // Capacity deductions (lbs)
  const LOAD_BLOCK_WEIGHT = 600;
  const WIRE_ROPE_WEIGHT = 150;
  const RIGGING_WEIGHT = 400;
  const STOWED_JIB_WEIGHT = 900;

  // Load Chart Table Data
  const BOOM_LENGTHS = [20, 30, 40, 50, 60, 70, 80, 90, 100]; // feet
  const RADII = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80]; // feet

  // Calculate gross capacity based on boom length and radius
  const calculateCapacityLimits = (boom: number, rad: number, outrigger: string) => {
    // Structural limit (boom strength)
    let structuralLimit = 50000;
    const boomFactor = Math.max(0.3, 1 - (boom - 20) / 100);
    structuralLimit = Math.round(structuralLimit * boomFactor * 0.9);
    
    // Stability limit (tipping point)
    let stabilityLimit = 50000;
    const radiusFactor = Math.max(0.2, 1 - (rad - 10) / 80);
    const outriggerFactor = outrigger === 'extended' ? 1.0 : 
                           outrigger === 'intermediate' ? 0.7 : 0.4;
    stabilityLimit = Math.round(stabilityLimit * radiusFactor * outriggerFactor);
    
    // Gross capacity is the minimum of both limits
    const grossCapacity = Math.min(structuralLimit, stabilityLimit);
    const limitingFactor = structuralLimit < stabilityLimit ? 'structural' : 'stability';
    
    return { grossCapacity, structuralLimit, stabilityLimit, limitingFactor };
  };

  // Generate load chart table data
  const loadChartData = useMemo(() => {
    const data: { [key: string]: { [key: string]: number } } = {};
    
    BOOM_LENGTHS.forEach(boom => {
      data[boom] = {};
      RADII.forEach(rad => {
        if (rad <= boom) { // Only valid combinations
          const { grossCapacity } = calculateCapacityLimits(boom, rad, outriggerPosition);
          data[boom][rad] = grossCapacity;
        } else {
          data[boom][rad] = 0; // Invalid combination
        }
      });
    });
    
    return data;
  }, [outriggerPosition]);

  // Find closest boom and radius in table
  const getClosestTableCell = (boom: number, rad: number) => {
    const closestBoom = BOOM_LENGTHS.reduce((prev, curr) => 
      Math.abs(curr - boom) < Math.abs(prev - boom) ? curr : prev
    );
    const closestRadius = RADII.reduce((prev, curr) => 
      Math.abs(curr - rad) < Math.abs(prev - rad) ? curr : prev
    );
    return { boom: closestBoom, radius: closestRadius };
  };

  const currentCell = getClosestTableCell(boomLength[0], radius[0]);

  const capacityLimits = useMemo(() => 
    calculateCapacityLimits(boomLength[0], radius[0], outriggerPosition),
    [boomLength, radius, outriggerPosition]
  );

  const grossCapacity = capacityLimits.grossCapacity;

  const totalDeductions = useMemo(() => {
    let deductions = LOAD_BLOCK_WEIGHT + WIRE_ROPE_WEIGHT + RIGGING_WEIGHT;
    if (jibStowed) {
      deductions += STOWED_JIB_WEIGHT;
    }
    return deductions;
  }, [jibStowed]);

  const netCapacity = grossCapacity - totalDeductions;
  const currentLoad = loadWeight[0];
  const safetyMargin = netCapacity - currentLoad;
  const capacityUsage = (currentLoad / netCapacity) * 100;

  // Calculate boom angle
  const boomAngle = useMemo(() => {
    const height = Math.sqrt(Math.pow(boomLength[0], 2) - Math.pow(radius[0], 2));
    return Math.atan2(height, radius[0]) * (180 / Math.PI);
  }, [boomLength, radius]);

  // Safety status
  const getSafetyStatus = () => {
    if (currentLoad > netCapacity) {
      return { 
        status: 'danger', 
        label: 'DANGER', 
        color: 'bg-red-500',
        icon: AlertCircle,
        message: `Exceeds ${capacityLimits.limitingFactor === 'structural' ? 'Structural' : 'Stability'} Limit`
      };
    } else if (capacityUsage > 90) {
      return { 
        status: 'warning', 
        label: 'WARNING', 
        color: 'bg-yellow-500',
        icon: AlertTriangle,
        message: 'Near Capacity Limit'
      };
    } else {
      return { 
        status: 'safe', 
        label: 'SAFE', 
        color: 'bg-green-500',
        icon: CheckCircle,
        message: unitSystem === 'imperial' ? 'آمن للرفع' : 'Safe to Lift'
      };
    }
  };

  const safetyStatus = getSafetyStatus();

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-700 py-4">
        <div className="container mx-auto flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Construction className="h-8 w-8 text-orange-500" />
              <h1 className="text-2xl font-black text-white">Mobile Crane Load Chart Simulator</h1>
            </div>
            <p className="text-sm text-slate-400 mt-1">محاكي تفاعلي لجداول أحمال الرافعات المتحركة</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={unitSystem === 'imperial' ? 'default' : 'outline'}
              onClick={() => setUnitSystem('imperial')}
              size="sm"
            >
              Imperial (ft, lbs)
            </Button>
            <Button
              variant={unitSystem === 'metric' ? 'default' : 'outline'}
              onClick={() => setUnitSystem('metric')}
              size="sm"
            >
              Metric (m, kg)
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-6">
        {/* Safety Status Banner */}
        <Card className={`${safetyStatus.color} text-white p-6 mb-6`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <safetyStatus.icon className="w-12 h-12" />
              <div>
                <h2 className="text-3xl font-black">{safetyStatus.label}</h2>
                <p className="text-lg">{safetyStatus.message}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-90">Boom: {boomLength[0]} ft | Radius: {radius[0]} ft</p>
              <p className="text-sm opacity-90">Outrigger: {outriggerPosition.toUpperCase()}</p>
            </div>
          </div>
        </Card>

        {/* Interactive Load Chart Table */}
        <Card className="bg-slate-800 border-slate-700 p-6 mb-6">
          <h3 className="text-2xl font-bold mb-4 text-white">
            Interactive Load Chart Table | جدول الأحمال التفاعلي
          </h3>
          <p className="text-sm text-slate-400 mb-4">
            Yellow cell indicates current configuration | الخلية الصفراء تشير إلى الإعداد الحالي
          </p>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-700">
                  <th className="border border-slate-600 p-2 text-orange-500 font-bold">
                    {unitSystem === 'imperial' ? 'Radius (ft)' : 'Radius (m)'}<br/>↓ {unitSystem === 'imperial' ? 'Boom Length (ft)' : 'Boom Length (m)'} →
                  </th>
                  {BOOM_LENGTHS.map(boom => (
                    <th key={boom} className="border border-slate-600 p-2 text-orange-500 font-bold min-w-[70px]">
                      {unitSystem === 'imperial' ? boom : ftToM(boom)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RADII.map(rad => (
                  <tr key={rad}>
                    <td className="border border-slate-600 p-2 bg-slate-700 text-orange-500 font-bold text-center">
                      {unitSystem === 'imperial' ? rad : ftToM(rad)}
                    </td>
                    {BOOM_LENGTHS.map(boom => {
                      const capacity = loadChartData[boom]?.[rad] || 0;
                      const isCurrentCell = currentCell.boom === boom && currentCell.radius === rad;
                      const isValid = rad <= boom;
                      
                      return (
                        <td 
                          key={boom}
                          className={`border border-slate-600 p-2 text-center font-semibold transition-colors ${
                            isCurrentCell 
                              ? 'bg-yellow-500 text-slate-900' 
                              : isValid 
                                ? 'bg-slate-800 text-white hover:bg-slate-750' 
                                : 'bg-slate-900 text-slate-600'
                          }`}
                        >
                          {isValid ? (unitSystem === 'imperial' ? capacity.toLocaleString() : lbsToKg(capacity)) : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Current Point Data */}
          <div className="mt-6 bg-slate-900 p-4 rounded-lg border-l-4 border-yellow-500">
            <h4 className="text-lg font-bold text-yellow-500 mb-3">
              Current Configuration Data | بيانات الإعداد الحالي
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-slate-400">Boom Length</p>
                <p className="text-xl font-bold text-white">
                  {unitSystem === 'imperial' ? `${boomLength[0]} ft` : `${ftToM(boomLength[0])} m`}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Operating Radius</p>
                <p className="text-xl font-bold text-white">
                  {unitSystem === 'imperial' ? `${radius[0]} ft` : `${ftToM(radius[0])} m`}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Gross Capacity</p>
                <p className="text-xl font-bold text-white">
                  {unitSystem === 'imperial' ? `${grossCapacity.toLocaleString()} lbs` : `${lbsToKg(grossCapacity)} kg`}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Limiting Factor</p>
                <Badge className={capacityLimits.limitingFactor === 'structural' ? 'bg-orange-600' : 'bg-blue-600'}>
                  {capacityLimits.limitingFactor === 'structural' ? '🔧 Structural' : '⚖️ Stability'}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-slate-400">Structural Limit</p>
                <p className="text-lg font-semibold text-slate-300">
                  {unitSystem === 'imperial' ? `${capacityLimits.structuralLimit.toLocaleString()} lbs` : `${lbsToKg(capacityLimits.structuralLimit)} kg`}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Stability Limit</p>
                <p className="text-lg font-semibold text-slate-300">
                  {unitSystem === 'imperial' ? `${capacityLimits.stabilityLimit.toLocaleString()} lbs` : `${lbsToKg(capacityLimits.stabilityLimit)} kg`}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Two Column Layout - Visualization and Controls */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Crane Visualization */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-xl font-bold mb-4 text-white">
              Crane Visualization | رسم الرافعة
            </h3>
            <div className="relative bg-slate-900 rounded-lg p-4" style={{ height: '400px' }}>
              <svg viewBox="0 0 400 300" className="w-full h-full">
                {/* Ground */}
                <line x1="0" y1="280" x2="400" y2="280" stroke="#475569" strokeWidth="3" />
                
                {/* Outriggers */}
                {outriggerPosition !== 'retracted' && (
                  <>
                    <line 
                      x1={outriggerPosition === 'extended' ? 80 : 120} 
                      y1="280" 
                      x2="150" 
                      y2="280" 
                      stroke="#f97316" 
                      strokeWidth="4" 
                    />
                    <line 
                      x1="250" 
                      y1="280" 
                      x2={outriggerPosition === 'extended' ? 320 : 280} 
                      y2="280" 
                      stroke="#f97316" 
                      strokeWidth="4" 
                    />
                    <circle cx={outriggerPosition === 'extended' ? 80 : 120} cy="280" r="6" fill="#f97316" />
                    <circle cx={outriggerPosition === 'extended' ? 320 : 280} cy="280" r="6" fill="#f97316" />
                  </>
                )}
                
                {/* Crane Base */}
                <rect x="150" y="240" width="100" height="40" fill="#1e293b" stroke="#f97316" strokeWidth="2" />
                
                {/* Boom */}
                {(() => {
                  const boomLengthPx = (boomLength[0] / 100) * 200;
                  const angleRad = boomAngle * (Math.PI / 180);
                  const endX = 200 + boomLengthPx * Math.cos(angleRad);
                  const endY = 240 - boomLengthPx * Math.sin(angleRad);
                  
                  return (
                    <>
                      <line 
                        x1="200" 
                        y1="240" 
                        x2={endX} 
                        y2={endY} 
                        stroke={safetyStatus.status === 'danger' ? '#ef4444' : '#f97316'} 
                        strokeWidth="6" 
                      />
                      
                      {/* Load */}
                      <circle cx={endX} cy={endY} r="8" fill={safetyStatus.status === 'danger' ? '#ef4444' : '#22c55e'} />
                      <line x1={endX} y1={endY} x2={endX} y2={endY + 20} stroke="#94a3b8" strokeWidth="2" strokeDasharray="2,2" />
                      <rect 
                        x={endX - 10} 
                        y={endY + 20} 
                        width="20" 
                        height="15" 
                        fill={safetyStatus.status === 'danger' ? '#ef4444' : '#3b82f6'} 
                        stroke="#1e293b" 
                        strokeWidth="1"
                      />
                      
                      {/* Boom Angle Arc */}
                      <path
                        d={`M 220 240 A 20 20 0 0 1 ${200 + 20 * Math.cos(angleRad)} ${240 - 20 * Math.sin(angleRad)}`}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="1"
                      />
                      <text x="225" y="245" fill="#94a3b8" fontSize="10">{boomAngle.toFixed(0)}°</text>
                      
                      {/* Radius Line */}
                      <line 
                        x1="200" 
                        y1="280" 
                        x2={endX} 
                        y2="280" 
                        stroke="#94a3b8" 
                        strokeWidth="1" 
                        strokeDasharray="4,4" 
                      />
                      <text 
                        x={(200 + endX) / 2} 
                        y="295" 
                        fill="#94a3b8" 
                        fontSize="10" 
                        textAnchor="middle"
                      >
                        Radius: {unitSystem === 'imperial' ? `${radius[0]} ft` : `${ftToM(radius[0])} m`}
                      </text>
                    </>
                  );
                })()}
              </svg>
              
              {/* Visualization Legend */}
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-orange-500 rounded"></div>
                  <span>Boom: {unitSystem === 'imperial' ? `${boomLength[0]} ft` : `${ftToM(boomLength[0])} m`}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-slate-500 rounded"></div>
                  <span>Angle: {boomAngle.toFixed(1)}°</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Crane Configuration Controls */}
          <Card className="bg-slate-800 border-slate-700 p-6">
            <h3 className="text-xl font-bold mb-4 text-white">
              Crane Configuration | إعدادات الرافعة
            </h3>

            <div className="space-y-6">
              {/* Boom Length */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="text-white">Boom Length | طول الذراع</Label>
                  <span className="text-orange-500 font-bold">
                    {unitSystem === 'imperial' ? `${boomLength[0]} ft` : `${ftToM(boomLength[0])} m`}
                  </span>
                </div>
                <Slider
                  value={boomLength}
                  onValueChange={setBoomLength}
                  min={20}
                  max={100}
                  step={10}
                  className="w-full"
                />
              </div>

              {/* Operating Radius */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="text-white">Operating Radius | نصف القطر</Label>
                  <span className="text-orange-500 font-bold">
                    {unitSystem === 'imperial' ? `${radius[0]} ft` : `${ftToM(radius[0])} m`}
                  </span>
                </div>
                <Slider
                  value={radius}
                  onValueChange={setRadius}
                  min={10}
                  max={80}
                  step={5}
                  className="w-full"
                />
              </div>

              {/* Load Weight */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="text-white">Load Weight | وزن الحمولة</Label>
                  <span className="text-orange-500 font-bold">
                    {unitSystem === 'imperial' 
                      ? `${loadWeight[0].toLocaleString()} lbs` 
                      : `${lbsToKg(loadWeight[0])} kg`}
                  </span>
                </div>
                <Slider
                  value={loadWeight}
                  onValueChange={setLoadWeight}
                  min={0}
                  max={50000}
                  step={500}
                  className="w-full"
                />
              </div>

              {/* Outrigger Position */}
              <div>
                <Label className="text-white mb-3 block">Outrigger Position | وضع الدعامات</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant={outriggerPosition === 'retracted' ? 'default' : 'outline'}
                    onClick={() => setOutriggerPosition('retracted')}
                    size="sm"
                  >
                    Retracted
                  </Button>
                  <Button
                    variant={outriggerPosition === 'intermediate' ? 'default' : 'outline'}
                    onClick={() => setOutriggerPosition('intermediate')}
                    size="sm"
                  >
                    Intermediate
                  </Button>
                  <Button
                    variant={outriggerPosition === 'extended' ? 'default' : 'outline'}
                    onClick={() => setOutriggerPosition('extended')}
                    size="sm"
                  >
                    Extended
                  </Button>
                </div>
              </div>

              {/* Jib Configuration */}
              <div>
                <Label className="text-white mb-3 block">Jib Configuration</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={jibStowed ? 'default' : 'outline'}
                    onClick={() => setJibStowed(true)}
                    size="sm"
                  >
                    Stowed
                  </Button>
                  <Button
                    variant={!jibStowed ? 'default' : 'outline'}
                    onClick={() => setJibStowed(false)}
                    size="sm"
                  >
                    Not Installed
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Capacity Calculations */}
        <Card className="bg-slate-800 border-slate-700 p-6">
          <h3 className="text-xl font-bold mb-4 text-white">
            Capacity Calculations | حسابات السعة
          </h3>

          {/* Key Formula */}
          <div className="bg-slate-900 p-4 rounded-lg border-l-4 border-blue-500 mb-6">
            <h4 className="text-lg font-bold text-blue-400 mb-2">
              Key Formula | المعادلة الأساسية
            </h4>
            <div className="text-center">
              <p className="text-xl font-mono text-white">
                <span className="text-blue-400">Gross Capacity</span> - <span className="text-orange-500">Deductions</span> = <span className="text-green-400">Net Capacity</span>
              </p>
              <p className="text-sm text-slate-400 mt-2">
                Never exceed Net Capacity | لا تتجاوز السعة الصافية أبداً
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-700">
                <span className="text-slate-300">Net Capacity</span>
                <span className="text-2xl font-bold text-green-400">
                  {unitSystem === 'imperial' 
                    ? `${netCapacity.toLocaleString()} lbs` 
                    : `${lbsToKg(netCapacity)} kg`}
                </span>
              </div>

                <div className="space-y-2 text-sm mt-4">
                <div className="flex justify-between">
                  <span className="text-slate-400">Gross Capacity</span>
                  <span className="text-white">
                    {unitSystem === 'imperial' 
                      ? `${grossCapacity.toLocaleString()} lbs` 
                      : `${lbsToKg(grossCapacity)} kg`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Load Block</span>
                  <span>
                    -{unitSystem === 'imperial' 
                      ? `${LOAD_BLOCK_WEIGHT} lbs` 
                      : `${lbsToKg(LOAD_BLOCK_WEIGHT)} kg`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Wire Rope</span>
                  <span>
                    -{unitSystem === 'imperial' 
                      ? `${WIRE_ROPE_WEIGHT} lbs` 
                      : `${lbsToKg(WIRE_ROPE_WEIGHT)} kg`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Rigging</span>
                  <span>
                    -{unitSystem === 'imperial' 
                      ? `${RIGGING_WEIGHT} lbs` 
                      : `${lbsToKg(RIGGING_WEIGHT)} kg`}
                  </span>
                </div>
                {jibStowed && (
                  <div className="flex justify-between text-slate-400">
                    <span>Stowed Jib</span>
                    <span>
                      -{unitSystem === 'imperial' 
                        ? `${STOWED_JIB_WEIGHT} lbs` 
                        : `${lbsToKg(STOWED_JIB_WEIGHT)} kg`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-700">
                <span className="text-slate-300">Current Load</span>
                <span className="text-2xl font-bold text-white">
                  {unitSystem === 'imperial' 
                    ? `${currentLoad.toLocaleString()} lbs` 
                    : `${lbsToKg(currentLoad)} kg`}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">Capacity Usage</span>
                  <span className={`font-bold ${capacityUsage > 90 ? 'text-red-500' : capacityUsage > 75 ? 'text-yellow-500' : 'text-green-500'}`}>
                    {capacityUsage.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full transition-all ${capacityUsage > 90 ? 'bg-red-500' : capacityUsage > 75 ? 'bg-yellow-500' : 'bg-green-500'}`}
                    style={{ width: `${Math.min(capacityUsage, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-slate-900 p-4 rounded border-l-4 border-green-500 mt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-white">Safety Margin | هامش الأمان</span>
                  <span className={`text-2xl font-black ${safetyMargin > 0 ? 'text-green-400' : 'text-red-500'}`}>
                    {unitSystem === 'imperial' 
                      ? `${safetyMargin.toLocaleString()} lbs` 
                      : `${lbsToKg(safetyMargin)} kg`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}

